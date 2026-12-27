-- Rider withdrawal commission and an auditable platform wallet.
alter table public.platform_settings
  add column if not exists rider_commission_percent numeric(5,2) not null default 2
  check (rider_commission_percent between 0 and 99.99);

alter table public.rider_withdrawal_requests
  add column if not exists commission_percent numeric(5,2),
  add column if not exists commission_amount_rwf bigint,
  add column if not exists payout_amount_rwf bigint;
update public.rider_withdrawal_requests
  set commission_percent=0,commission_amount_rwf=0,payout_amount_rwf=amount_rwf
  where commission_percent is null or commission_amount_rwf is null or payout_amount_rwf is null;
alter table public.rider_withdrawal_requests
  alter column commission_percent set default 0,
  alter column commission_percent set not null,
  alter column commission_amount_rwf set default 0,
  alter column commission_amount_rwf set not null,
  alter column payout_amount_rwf set not null,
  add constraint rider_withdrawal_commission_range check (commission_percent between 0 and 99.99),
  add constraint rider_withdrawal_amounts_check check (commission_amount_rwf >= 0 and payout_amount_rwf > 0 and commission_amount_rwf + payout_amount_rwf = amount_rwf);

create table if not exists public.platform_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  wallet_type text not null check (wallet_type in ('rider_funds','commission')),
  source_type text not null check (source_type in ('shop_delivery_remittance','shop_commission','rider_payout','rider_withdrawal_commission')),
  source_id uuid not null,
  direction text not null check (direction in ('credit','debit')),
  amount_rwf bigint not null check (amount_rwf > 0),
  description text not null,
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  unique(wallet_type,source_type,source_id),
  check ((wallet_type='rider_funds' and source_type in ('shop_delivery_remittance','rider_payout')) or
         (wallet_type='commission' and source_type in ('shop_commission','rider_withdrawal_commission')))
);
create index if not exists platform_wallet_transactions_type_date_idx
  on public.platform_wallet_transactions(wallet_type,created_at desc);
alter table public.platform_wallet_transactions enable row level security;
revoke all on public.platform_wallet_transactions from anon,authenticated;

insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by,created_at)
select case when settlement_type='delivery_fees' then 'rider_funds' else 'commission' end,
  case when settlement_type='delivery_fees' then 'shop_delivery_remittance' else 'shop_commission' end,
  id,'credit',amount_rwf,case when settlement_type='delivery_fees' then 'Shop rider-fee remittance: ' else 'Shop platform commission: ' end||shop_name,recorded_by,created_at
from public.shop_settlements on conflict(wallet_type,source_type,source_id) do nothing;
insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by,created_at)
select 'rider_funds','rider_payout',id,'debit',payout_amount_rwf,'Net rider withdrawal payout',reviewed_by,coalesce(reviewed_at,requested_at)
from public.rider_withdrawal_requests where status='approved'
on conflict(wallet_type,source_type,source_id) do nothing;
insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by,created_at)
select 'commission','rider_withdrawal_commission',id,'credit',commission_amount_rwf,'Rider withdrawal commission',reviewed_by,coalesce(reviewed_at,requested_at)
from public.rider_withdrawal_requests where status='approved' and commission_amount_rwf>0
on conflict(wallet_type,source_type,source_id) do nothing;

create or replace function public.can_manage_platform_finance(p_permission text default 'riders')
returns boolean language sql stable security definer set search_path = '' as $$
  select public.is_platform_admin() or exists (
    select 1 from public.platform_staff_members staff
    where staff.active
      and lower(staff.email)=lower(coalesce((select auth.jwt()->>'email'),''))
      and (p_permission=any(staff.permissions) or 'finance'=any(staff.permissions))
  );
$$;
revoke all on function public.can_manage_platform_finance(text) from public,anon;
grant execute on function public.can_manage_platform_finance(text) to authenticated;
drop policy if exists "Platform finance staff can read rider wallet ledger" on public.rider_wallet_transactions;
create policy "Platform finance staff can read rider wallet ledger" on public.rider_wallet_transactions
  for select to authenticated using (public.can_manage_platform_finance('riders'));
drop policy if exists "Platform finance staff can read rider withdrawals" on public.rider_withdrawal_requests;
create policy "Platform finance staff can read rider withdrawals" on public.rider_withdrawal_requests
  for select to authenticated using (public.can_manage_platform_finance('riders'));
drop policy if exists "Platform finance staff can read shop settlements" on public.shop_settlements;
create policy "Platform finance staff can read shop settlements" on public.shop_settlements
  for select to authenticated using (public.can_manage_platform_finance('shops'));

-- Permit finance-authorized staff to reconcile shop balances while sellers
-- remain restricted to the shops they manage.
create or replace function public.get_shop_financial_balances(p_shop_id uuid default null)
returns table(shop_id uuid,total_sales_rwf bigint,rider_delivery_owed_rwf bigint,
  platform_commission_owed_rwf bigint,commission_rate_percent numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() and not public.can_manage_platform_finance('shops')
     and p_shop_id is not null and not public.is_shop_manager(p_shop_id) then
    raise exception 'Not authorized to view shop financial balances';
  end if;
  return query
  with eligible as (
    select o.id,o.shop_id,o.items_subtotal_rwf,o.delivery_fee_rwf
    from public.orders o where o.status='delivered' and o.payment_status='paid' and o.completed_by_customer
      and (p_shop_id is null or o.shop_id=p_shop_id)
  ), totals as (
    select e.shop_id,coalesce(sum(e.items_subtotal_rwf),0)::bigint sales,
      coalesce(sum(e.delivery_fee_rwf),0)::bigint fees,
      coalesce(sum(round(e.items_subtotal_rwf*coalesce(s.commission_rate_percent,ps.sales_commission_percent)/100.0)),0)::bigint commission,
      coalesce(s.commission_rate_percent,ps.sales_commission_percent)::numeric rate
    from eligible e join public.shops s on s.id=e.shop_id cross join public.platform_settings ps
    where ps.singleton group by e.shop_id,s.commission_rate_percent,ps.sales_commission_percent
  ), rider_paid as (
    select a.shop_id,sum(a.amount_rwf)::bigint amount from public.rider_withdrawal_shop_allocations a
      join public.rider_withdrawal_requests w on w.id=a.withdrawal_id and w.status='approved'
      where p_shop_id is null or a.shop_id=p_shop_id group by a.shop_id
  ), settlements as (
    select ss.shop_id,coalesce(sum(ss.amount_rwf) filter(where settlement_type='delivery_fees'),0)::bigint delivery,
      coalesce(sum(ss.amount_rwf) filter(where settlement_type='commission'),0)::bigint commission
    from public.shop_settlements ss where p_shop_id is null or ss.shop_id=p_shop_id group by ss.shop_id
  )
  select s.id,coalesce(t.sales,0),greatest(0,coalesce(t.fees,0)-coalesce(r.amount,0)-coalesce(st.delivery,0)),
    greatest(0,coalesce(t.commission,0)-coalesce(st.commission,0)),coalesce(t.rate,ps.sales_commission_percent)::numeric
  from public.shops s cross join public.platform_settings ps left join totals t on t.shop_id=s.id
    left join rider_paid r on r.shop_id=s.id left join settlements st on st.shop_id=s.id
  where ps.singleton and (p_shop_id is null or s.id=p_shop_id)
    and (public.is_platform_admin() or public.can_manage_platform_finance('shops') or public.is_shop_manager(s.id));
end $$;
revoke all on function public.get_shop_financial_balances(uuid) from public,anon;
grant execute on function public.get_shop_financial_balances(uuid) to authenticated;

create or replace function public.set_rider_commission_rate(p_commission_percent numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.can_manage_platform_finance('settings') then raise exception 'You do not have permission to update rider commission'; end if;
  if p_commission_percent is null or p_commission_percent not between 0 and 99.99 then
    raise exception 'Rider commission must be between 0 and 99.99 percent';
  end if;
  update public.platform_settings set rider_commission_percent=p_commission_percent,updated_at=now(),updated_by=(select auth.uid()) where singleton;
end $$;
revoke all on function public.set_rider_commission_rate(numeric) from public,anon;
grant execute on function public.set_rider_commission_rate(numeric) to authenticated;

create or replace function public.get_platform_wallet_summary()
returns table(rider_funds_balance_rwf bigint,commission_balance_rwf bigint,
  rider_remittances_received_rwf bigint,rider_payouts_sent_rwf bigint,commissions_received_rwf bigint,
  pending_rider_payouts_rwf bigint)
language sql stable security definer set search_path = '' as $$
  select
    (coalesce(sum(case when wallet_type='rider_funds' then (case when direction='credit' then amount_rwf else -amount_rwf end) else 0 end),0)
      -coalesce((select sum(w.payout_amount_rwf) from public.rider_withdrawal_requests w where w.status='pending' and (public.can_manage_platform_finance('riders') or public.can_manage_platform_finance('shops'))),0))::bigint,
    coalesce(sum(case when wallet_type='commission' then (case when direction='credit' then amount_rwf else -amount_rwf end) else 0 end),0)::bigint,
    coalesce(sum(amount_rwf) filter(where source_type='shop_delivery_remittance' and direction='credit'),0)::bigint,
    coalesce(sum(amount_rwf) filter(where source_type='rider_payout' and direction='debit'),0)::bigint,
    coalesce(sum(amount_rwf) filter(where wallet_type='commission' and direction='credit'),0)::bigint,
    coalesce((select sum(w.payout_amount_rwf) from public.rider_withdrawal_requests w where w.status='pending' and (public.can_manage_platform_finance('riders') or public.can_manage_platform_finance('shops'))),0)::bigint
  from public.platform_wallet_transactions
  where public.can_manage_platform_finance('riders') or public.can_manage_platform_finance('shops');
$$;
revoke all on function public.get_platform_wallet_summary() from public,anon;
grant execute on function public.get_platform_wallet_summary() to authenticated;

create or replace function public.request_rider_withdrawal(p_amount_rwf bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_balance bigint; v_id uuid; v_rate numeric(5,2); v_commission bigint; v_payout bigint;
begin
  if not public.is_rider() then raise exception 'Only approved riders can request a withdrawal'; end if;
  if p_amount_rwf is null or p_amount_rwf <= 0 then raise exception 'Enter a valid withdrawal amount'; end if;
  perform 1 from public.rider_profiles where user_id=v_uid for update;
  select coalesce(sum(case when direction='credit' then amount_rwf else -amount_rwf end),0) into v_balance
    from public.rider_wallet_transactions where rider_id=v_uid;
  select v_balance-coalesce(sum(amount_rwf),0) into v_balance
    from public.rider_withdrawal_requests where rider_id=v_uid and status='pending';
  if p_amount_rwf > v_balance then raise exception 'Withdrawal exceeds your available balance'; end if;
  select rider_commission_percent into v_rate from public.platform_settings where singleton;
  v_commission:=round(p_amount_rwf*v_rate/100.0)::bigint;
  v_payout:=p_amount_rwf-v_commission;
  if v_payout<=0 then raise exception 'The commission leaves no payout amount'; end if;
  insert into public.rider_withdrawal_requests(rider_id,amount_rwf,commission_percent,commission_amount_rwf,payout_amount_rwf)
    values(v_uid,p_amount_rwf,v_rate,v_commission,v_payout) returning id into v_id;
  return v_id;
end $$;
revoke all on function public.request_rider_withdrawal(bigint) from public,anon;
grant execute on function public.request_rider_withdrawal(bigint) to authenticated;

-- Record shop remittances into the platform's appropriate wallet at the same
-- time the shop balance is cleared.
create or replace function public.record_shop_settlement(p_shop_id uuid,p_settlement_type text,p_amount_rwf bigint,p_reference_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_shop_name text; v_shop_code text; v_actor_name text; v_due bigint;
begin
  if not public.can_manage_platform_finance('shops') then
    raise exception 'You do not have permission to record shop payments';
  end if;
  if p_settlement_type not in ('delivery_fees','commission') or p_amount_rwf is null or p_amount_rwf<=0 then raise exception 'Settlement values are invalid'; end if;
  select case when p_settlement_type='delivery_fees' then rider_delivery_owed_rwf else platform_commission_owed_rwf end into v_due
    from public.get_shop_financial_balances(p_shop_id);
  if p_amount_rwf>coalesce(v_due,0) then raise exception 'Settlement exceeds the outstanding shop balance'; end if;
  select name,slug into v_shop_name,v_shop_code from public.shops where id=p_shop_id;
  if not found then raise exception 'Shop was not found'; end if;
  select coalesce(full_name,'Platform Admin') into v_actor_name from public.profiles where id=(select auth.uid());
  insert into public.shop_settlements(shop_id,shop_name,shop_code,settlement_type,amount_rwf,recorded_by,recorded_by_name,reference_note)
    values(p_shop_id,v_shop_name,v_shop_code,p_settlement_type,p_amount_rwf,(select auth.uid()),coalesce(v_actor_name,'Platform Admin'),nullif(trim(p_reference_note),'')) returning id into v_id;
  insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by)
    values(case when p_settlement_type='delivery_fees' then 'rider_funds' else 'commission' end,
      case when p_settlement_type='delivery_fees' then 'shop_delivery_remittance' else 'shop_commission' end,
      v_id,'credit',p_amount_rwf,case when p_settlement_type='delivery_fees' then 'Shop rider-fee remittance: ' else 'Shop platform commission: ' end||v_shop_name,(select auth.uid()));
  return v_id;
end $$;
revoke all on function public.record_shop_settlement(uuid,text,bigint,text) from public,anon;
grant execute on function public.record_shop_settlement(uuid,text,bigint,text) to authenticated;

-- Complete payout accounting. The rider's wallet is debited by the gross
-- requested amount; the rider gets the net amount and commission enters its own wallet.
create or replace function public.review_rider_withdrawal(p_request_id uuid,p_approve boolean,p_admin_note text default null,p_transaction_reference text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_request public.rider_withdrawal_requests%rowtype; v_order record; v_left bigint; v_available bigint;
begin
  if not public.can_manage_platform_finance('riders') then raise exception 'You do not have permission to review rider withdrawals'; end if;
  if p_approve and nullif(trim(p_transaction_reference),'') is null then raise exception 'Enter the real mobile money transaction reference before approval'; end if;
  select * into v_request from public.rider_withdrawal_requests where id=p_request_id for update;
  if v_request.id is null or v_request.status <> 'pending' then raise exception 'Pending withdrawal request was not found'; end if;
  if p_approve then
    perform 1 from public.rider_profiles where user_id=v_request.rider_id for update;
    update public.rider_withdrawal_requests set status='approved',admin_note=nullif(trim(p_admin_note),''),transaction_reference=nullif(trim(p_transaction_reference),''),reviewed_by=(select auth.uid()),reviewed_at=now() where id=p_request_id;
    insert into public.rider_wallet_transactions(rider_id,withdrawal_id,direction,amount_rwf,description)
      values(v_request.rider_id,p_request_id,'debit',v_request.amount_rwf,'Approved withdrawal (gross)');
    insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by)
      values('rider_funds','rider_payout',p_request_id,'debit',v_request.payout_amount_rwf,'Net rider withdrawal payout',(select auth.uid()));
    if v_request.commission_amount_rwf>0 then
      insert into public.platform_wallet_transactions(wallet_type,source_type,source_id,direction,amount_rwf,description,recorded_by)
        values('commission','rider_withdrawal_commission',p_request_id,'credit',v_request.commission_amount_rwf,'Rider withdrawal commission',(select auth.uid()));
    end if;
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
