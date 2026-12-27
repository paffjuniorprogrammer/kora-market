-- Keep shop liabilities and rider payout deductions on one auditable ledger.
create table if not exists public.rider_withdrawal_shop_allocations (
  withdrawal_id uuid not null references public.rider_withdrawal_requests(id) on delete restrict,
  order_id uuid not null references public.orders(id) on delete restrict,
  shop_id uuid not null references public.shops(id) on delete restrict,
  amount_rwf bigint not null check (amount_rwf > 0),
  created_at timestamptz not null default now(),
  primary key (withdrawal_id, order_id)
);
alter table public.rider_withdrawal_shop_allocations enable row level security;
revoke all on public.rider_withdrawal_shop_allocations from anon, authenticated;

create or replace function public.get_shop_financial_balances(p_shop_id uuid default null)
returns table(shop_id uuid, total_sales_rwf bigint, rider_delivery_owed_rwf bigint,
  platform_commission_owed_rwf bigint, commission_rate_percent numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() and p_shop_id is not null and not public.is_shop_manager(p_shop_id) then
    raise exception 'Not authorized to view shop financial balances';
  end if;
  return query
  with eligible as (
    select o.id,o.shop_id,o.rider_id,o.items_subtotal_rwf,o.delivery_fee_rwf
    from public.orders o
    where o.status='delivered' and o.payment_status='paid' and o.completed_by_customer
      and (p_shop_id is null or o.shop_id=p_shop_id)
  ), totals as (
    select e.shop_id,coalesce(sum(e.items_subtotal_rwf),0)::bigint as sales,
      coalesce(sum(e.delivery_fee_rwf),0)::bigint as fees,
      coalesce(sum(round(e.items_subtotal_rwf * coalesce(s.commission_rate_percent,ps.sales_commission_percent) / 100.0)),0)::bigint as commission,
      coalesce(s.commission_rate_percent,ps.sales_commission_percent)::numeric as rate
    from eligible e join public.shops s on s.id=e.shop_id
      cross join public.platform_settings ps
    where ps.singleton
    group by e.shop_id,s.commission_rate_percent,ps.sales_commission_percent
  ), paid_to_riders as (
    select a.shop_id,sum(a.amount_rwf)::bigint amount
    from public.rider_withdrawal_shop_allocations a
      join public.rider_withdrawal_requests w on w.id=a.withdrawal_id and w.status='approved'
    where p_shop_id is null or a.shop_id=p_shop_id group by a.shop_id
  ), settled as (
    select ss.shop_id,
      coalesce(sum(ss.amount_rwf) filter(where ss.settlement_type='delivery_fees'),0)::bigint delivery,
      coalesce(sum(ss.amount_rwf) filter(where ss.settlement_type='commission'),0)::bigint commission
    from public.shop_settlements ss where p_shop_id is null or ss.shop_id=p_shop_id group by ss.shop_id
  )
  select s.id,coalesce(t.sales,0),greatest(0,coalesce(t.fees,0)-coalesce(r.amount,0)-coalesce(st.delivery,0)),
    greatest(0,coalesce(t.commission,0)-coalesce(st.commission,0)),
    coalesce(t.rate,ps.sales_commission_percent)::numeric
  from public.shops s cross join public.platform_settings ps
  left join totals t on t.shop_id=s.id
  left join paid_to_riders r on r.shop_id=s.id
  left join settled st on st.shop_id=s.id
  where ps.singleton and (p_shop_id is null or s.id=p_shop_id)
    and (public.is_platform_admin() or public.is_shop_manager(s.id));
end $$;
revoke all on function public.get_shop_financial_balances(uuid) from public,anon;
grant execute on function public.get_shop_financial_balances(uuid) to authenticated;

-- A platform payout clears the oldest completed delivery fees earned by this rider.
create or replace function public.review_rider_withdrawal(p_request_id uuid,p_approve boolean,p_admin_note text default null,p_transaction_reference text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_request public.rider_withdrawal_requests%rowtype; v_order record; v_left bigint; v_available bigint;
begin
  if not public.is_platform_admin() then raise exception 'Only admins can review withdrawal requests'; end if;
  if p_approve and nullif(trim(p_transaction_reference),'') is null then raise exception 'Enter the real mobile money transaction reference before approval'; end if;
  select * into v_request from public.rider_withdrawal_requests where id=p_request_id for update;
  if v_request.id is null or v_request.status <> 'pending' then raise exception 'Pending withdrawal request was not found'; end if;
  if p_approve then
    -- Serialize allocations for a rider so concurrent approvals cannot clear
    -- the same delivery fee twice.
    perform 1 from public.rider_profiles where user_id=v_request.rider_id for update;
    update public.rider_withdrawal_requests set status='approved',admin_note=nullif(trim(p_admin_note),''),transaction_reference=nullif(trim(p_transaction_reference),''),reviewed_by=(select auth.uid()),reviewed_at=now() where id=p_request_id;
    insert into public.rider_wallet_transactions(rider_id,withdrawal_id,direction,amount_rwf,description)
      values(v_request.rider_id,p_request_id,'debit',v_request.amount_rwf,'Approved withdrawal');
    v_left:=v_request.amount_rwf;
    for v_order in
      select o.id,o.shop_id,o.delivery_fee_rwf,
        coalesce((select sum(a.amount_rwf) from public.rider_withdrawal_shop_allocations a join public.rider_withdrawal_requests w on w.id=a.withdrawal_id where a.order_id=o.id and w.status='approved'),0) already_allocated
      from public.orders o where o.rider_id=v_request.rider_id and o.status='delivered' and o.payment_status='paid' and o.completed_by_customer
      order by o.updated_at,o.id for update
    loop
      exit when v_left<=0;
      v_available:=greatest(0,v_order.delivery_fee_rwf-v_order.already_allocated);
      if v_available>0 then
        insert into public.rider_withdrawal_shop_allocations(withdrawal_id,order_id,shop_id,amount_rwf)
          values(p_request_id,v_order.id,v_order.shop_id,least(v_left,v_available));
        v_left:=v_left-least(v_left,v_available);
      end if;
    end loop;
  else
    update public.rider_withdrawal_requests set status='rejected',admin_note=nullif(trim(p_admin_note,''),''),reviewed_by=(select auth.uid()),reviewed_at=now() where id=p_request_id;
  end if;
end $$;
revoke all on function public.review_rider_withdrawal(uuid,boolean,text,text) from public,anon;
grant execute on function public.review_rider_withdrawal(uuid,boolean,text,text) to authenticated;

-- Do not let a shop be marked paid for more than its currently outstanding balance.
create or replace function public.record_shop_settlement(p_shop_id uuid,p_settlement_type text,p_amount_rwf bigint,p_reference_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_shop_name text; v_shop_code text; v_actor_name text; v_due bigint;
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can record settlements'; end if;
  if p_settlement_type not in ('delivery_fees','commission') or p_amount_rwf is null or p_amount_rwf<=0 then raise exception 'Settlement values are invalid'; end if;
  select case when p_settlement_type='delivery_fees' then rider_delivery_owed_rwf else platform_commission_owed_rwf end into v_due
    from public.get_shop_financial_balances(p_shop_id);
  if p_amount_rwf>coalesce(v_due,0) then raise exception 'Settlement exceeds the outstanding shop balance'; end if;
  select name,slug into v_shop_name,v_shop_code from public.shops where id=p_shop_id;
  if not found then raise exception 'Shop was not found'; end if;
  select coalesce(full_name,'Platform Admin') into v_actor_name from public.profiles where id=(select auth.uid());
  insert into public.shop_settlements(shop_id,shop_name,shop_code,settlement_type,amount_rwf,recorded_by,recorded_by_name,reference_note)
    values(p_shop_id,v_shop_name,v_shop_code,p_settlement_type,p_amount_rwf,(select auth.uid()),coalesce(v_actor_name,'Platform Admin'),nullif(trim(p_reference_note),'')) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.record_shop_settlement(uuid,text,bigint,text) from public,anon;
grant execute on function public.record_shop_settlement(uuid,text,bigint,text) to authenticated;

-- Nudge the subscribed shop row whenever a liability is cleared so the seller
-- dashboard's existing shop realtime channel refreshes its financial cards.
create or replace function public.touch_shop_finance_row()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.shops set updated_at=now() where id=new.shop_id;
  return new;
end $$;
drop trigger if exists trg_touch_shop_after_rider_allocation on public.rider_withdrawal_shop_allocations;
create trigger trg_touch_shop_after_rider_allocation after insert on public.rider_withdrawal_shop_allocations
  for each row execute function public.touch_shop_finance_row();
drop trigger if exists trg_touch_shop_after_settlement on public.shop_settlements;
create trigger trg_touch_shop_after_settlement after insert on public.shop_settlements
  for each row execute function public.touch_shop_finance_row();
