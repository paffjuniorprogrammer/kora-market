-- Table 1: Immutable Audit Trail of All Order Status Changes
create table public.order_status_logs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  previous_status public.order_status,
  new_status public.order_status not null,
  changed_by uuid references auth.users(id) on delete set null,
  actor_role text,
  notes text,
  created_at timestamptz not null default now()
);

create index order_status_logs_order_id_idx
  on public.order_status_logs (order_id, created_at asc);

-- Table 2: Mobile Money (MoMo) & Cash Payment Proofs
create table public.order_payment_proofs (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  payment_method text not null default 'momo',
  transaction_reference text not null check (char_length(trim(transaction_reference)) between 3 and 100),
  amount_rwf bigint not null check (amount_rwf >= 0),
  storage_path text not null check (char_length(trim(storage_path)) >= 3),
  review_status text not null default 'pending' check (review_status in ('pending', 'verified', 'rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now()
);

create index order_payment_proofs_order_id_idx
  on public.order_payment_proofs (order_id, created_at desc);

create index order_payment_proofs_uploaded_by_idx
  on public.order_payment_proofs (uploaded_by);

create index order_payment_proofs_review_status_idx
  on public.order_payment_proofs (review_status);

-- Automatic Status Change Trigger
create or replace function public.log_order_status_transition()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_role text := 'system';
begin
  if v_actor_id is not null then
    if public.is_platform_admin() then
      v_role := 'admin';
    elsif public.is_shop_member(coalesce(new.shop_id, old.shop_id)) then
      v_role := 'shop_merchant';
    elsif public.is_rider() then
      v_role := 'rider';
    else
      v_role := 'customer';
    end if;
  end if;

  if tg_op = 'INSERT' then
    insert into public.order_status_logs (
      order_id,
      previous_status,
      new_status,
      changed_by,
      actor_role,
      notes
    )
    values (
      new.id,
      null,
      new.status,
      coalesce(v_actor_id, new.customer_id),
      v_role,
      'Order placed'
    );
    return new;
  elsif tg_op = 'UPDATE' then
    if old.status is distinct from new.status then
      insert into public.order_status_logs (
        order_id,
        previous_status,
        new_status,
        changed_by,
        actor_role,
        notes
      )
      values (
        new.id,
        old.status,
        new.status,
        v_actor_id,
        v_role,
        case
          when new.status = 'accepted' then 'Shop accepted order'
          when new.status = 'preparing' then 'Shop is preparing items'
          when new.status = 'rider_assigned' then 'Rider assigned for delivery'
          when new.status = 'picked_up' then 'Rider picked up order from shop'
          when new.status = 'delivered' then 'Order successfully delivered'
          when new.status = 'cancelled' then 'Order was cancelled'
          else 'Status updated to ' || new.status::text
        end
      );
    end if;
    return new;
  end if;

  return null;
end;
$$;

create trigger on_order_status_logged
  after insert or update of status on public.orders
  for each row execute function public.log_order_status_transition();

-- Enable Row Level Security (RLS)
alter table public.order_status_logs enable row level security;
alter table public.order_payment_proofs enable row level security;

-- RLS Policies for order_status_logs
create policy "Authorized parties can view order status history"
  on public.order_status_logs for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders as o
      where o.id = order_status_logs.order_id
        and (
          o.customer_id = (select auth.uid())
          or public.is_shop_member(o.shop_id)
          or o.rider_id = (select auth.uid())
          or public.is_platform_admin()
          or (
            public.is_rider()
            and o.rider_id is null
            and o.status in ('accepted', 'preparing')
          )
        )
    )
  );

-- RLS Policies for order_payment_proofs
create policy "Users can view payment proofs for accessible orders"
  on public.order_payment_proofs for select
  to authenticated
  using (
    uploaded_by = (select auth.uid())
    or public.is_platform_admin()
    or exists (
      select 1
      from public.orders as o
      where o.id = order_payment_proofs.order_id
        and public.is_shop_member(o.shop_id)
    )
  );

create policy "Customers can upload payment proof for their order"
  on public.order_payment_proofs for insert
  to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and exists (
      select 1
      from public.orders as o
      where o.id = order_payment_proofs.order_id
        and o.customer_id = (select auth.uid())
    )
  );

create policy "Shop managers and admins can review payment proofs"
  on public.order_payment_proofs for update
  to authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1
      from public.orders as o
      where o.id = order_payment_proofs.order_id
        and public.is_shop_manager(o.shop_id)
    )
  )
  with check (
    public.is_platform_admin()
    or exists (
      select 1
      from public.orders as o
      where o.id = order_payment_proofs.order_id
        and public.is_shop_manager(o.shop_id)
    )
  );

-- RPC Function: Submit Payment Proof
create or replace function public.submit_order_payment_proof(
  p_order_id uuid,
  p_transaction_reference text,
  p_storage_path text,
  p_amount_rwf bigint,
  p_payment_method text default 'momo'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_proof_id uuid;
begin
  if v_customer_id is null then
    raise exception 'Authentication is required';
  end if;

  if not exists (
    select 1
    from public.orders
    where id = p_order_id
      and customer_id = v_customer_id
  ) then
    raise exception 'Order not found or access denied';
  end if;

  if p_transaction_reference is null or char_length(trim(p_transaction_reference)) < 3 then
    raise exception 'Valid transaction reference code is required';
  end if;

  if p_storage_path is null or char_length(trim(p_storage_path)) < 3 then
    raise exception 'Payment receipt image path is required';
  end if;

  insert into public.order_payment_proofs (
    order_id,
    uploaded_by,
    payment_method,
    transaction_reference,
    amount_rwf,
    storage_path,
    review_status
  )
  values (
    p_order_id,
    v_customer_id,
    coalesce(p_payment_method, 'momo'),
    trim(p_transaction_reference),
    p_amount_rwf,
    trim(p_storage_path),
    'pending'
  )
  returning id into v_proof_id;

  update public.orders
  set payment_status = 'pending_verification',
      payment_reference = trim(p_transaction_reference),
      payment_proof_path = trim(p_storage_path)
  where id = p_order_id;

  return v_proof_id;
end;
$$;

-- RPC Function: Review/Verify Payment Proof
create or replace function public.review_order_payment_proof(
  p_proof_id uuid,
  p_approve boolean,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reviewer_id uuid := (select auth.uid());
  v_order_id uuid;
  v_shop_id uuid;
begin
  if v_reviewer_id is null then
    raise exception 'Authentication is required';
  end if;

  select opp.order_id, o.shop_id
  into v_order_id, v_shop_id
  from public.order_payment_proofs as opp
  join public.orders as o on o.id = opp.order_id
  where opp.id = p_proof_id;

  if v_order_id is null then
    raise exception 'Payment proof not found';
  end if;

  if not (public.is_shop_manager(v_shop_id) or public.is_platform_admin()) then
    raise exception 'You do not have permission to review payments for this shop';
  end if;

  if p_approve then
    update public.order_payment_proofs
    set review_status = 'verified',
        reviewed_by = v_reviewer_id,
        reviewed_at = now(),
        rejection_reason = null
    where id = p_proof_id;

    update public.orders
    set payment_status = 'paid',
        status = case when status = 'received' then 'preparing'::public.order_status else status end
    where id = v_order_id;
  else
    update public.order_payment_proofs
    set review_status = 'rejected',
        reviewed_by = v_reviewer_id,
        reviewed_at = now(),
        rejection_reason = nullif(trim(p_rejection_reason), '')
    where id = p_proof_id;

    update public.orders
    set payment_status = 'not_paid'
    where id = v_order_id;
  end if;
end;
$$;

revoke all on function public.submit_order_payment_proof(uuid, text, text, bigint, text) from public;
revoke all on function public.review_order_payment_proof(uuid, boolean, text) from public;

grant execute on function public.submit_order_payment_proof(uuid, text, text, bigint, text) to authenticated;
grant execute on function public.review_order_payment_proof(uuid, boolean, text) to authenticated;
