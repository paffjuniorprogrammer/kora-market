-- Rider app dispatch, availability and auditable wallet foundation.
-- Apply after 20261206100000_shop_media_storage.sql.

create table public.rider_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  is_active boolean not null default false,
  latitude double precision,
  longitude double precision,
  location_updated_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (latitude is null or latitude between -90 and 90),
  check (longitude is null or longitude between -180 and 180)
);

create table public.rider_dispatch_settings (
  singleton boolean primary key default true check (singleton),
  offer_timeout_seconds integer not null default 45 check (offer_timeout_seconds between 15 and 600),
  max_offer_distance_km numeric(6,2) not null default 15 check (max_offer_distance_km between 1 and 100),
  delivery_base_fee_rwf bigint not null default 1500 check (delivery_base_fee_rwf between 0 and 100000),
  updated_at timestamptz not null default now()
);
insert into public.rider_dispatch_settings(singleton) values (true) on conflict (singleton) do nothing;

create table public.rider_order_offers (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  rider_id uuid not null references auth.users(id) on delete cascade,
  state text not null default 'offered' check (state in ('offered','accepted','declined','expired','superseded')),
  offered_at timestamptz not null default now(),
  expires_at timestamptz not null,
  responded_at timestamptz,
  unique(order_id, rider_id)
);
create index rider_offers_rider_state_expiry_idx on public.rider_order_offers(rider_id, state, expires_at);
create index rider_offers_order_state_idx on public.rider_order_offers(order_id, state, expires_at);

create table public.rider_wallet_transactions (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references auth.users(id) on delete restrict,
  order_id uuid references public.orders(id) on delete restrict,
  withdrawal_id uuid,
  direction text not null check (direction in ('credit','debit')),
  amount_rwf bigint not null check (amount_rwf > 0),
  description text not null,
  created_at timestamptz not null default now(),
  check ((order_id is not null and withdrawal_id is null and direction = 'credit') or (order_id is null and withdrawal_id is not null and direction = 'debit'))
);
create unique index rider_wallet_order_credit_unique on public.rider_wallet_transactions(order_id) where order_id is not null;
create unique index rider_wallet_withdraw_debit_unique on public.rider_wallet_transactions(withdrawal_id) where withdrawal_id is not null;

create table public.rider_withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  rider_id uuid not null references auth.users(id) on delete restrict,
  amount_rwf bigint not null check (amount_rwf > 0),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  rider_note text,
  admin_note text,
  transaction_reference text,
  reviewed_by uuid references auth.users(id),
  requested_at timestamptz not null default now(),
  reviewed_at timestamptz
);
alter table public.rider_wallet_transactions
  add constraint rider_wallet_withdrawal_fk foreign key (withdrawal_id) references public.rider_withdrawal_requests(id) on delete restrict;
create index rider_withdrawals_rider_date_idx on public.rider_withdrawal_requests(rider_id, requested_at desc);

alter table public.rider_profiles enable row level security;
alter table public.rider_dispatch_settings enable row level security;
alter table public.rider_order_offers enable row level security;
alter table public.rider_wallet_transactions enable row level security;
alter table public.rider_withdrawal_requests enable row level security;

create policy "Riders can read and update own rider profile" on public.rider_profiles
  for select to authenticated using (user_id = (select auth.uid()) and public.is_rider());
create policy "Riders can create own rider profile" on public.rider_profiles
  for insert to authenticated with check (user_id = (select auth.uid()) and public.is_rider());
create policy "Admins can manage rider profiles" on public.rider_profiles
  for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy "Riders and admins can read dispatch settings" on public.rider_dispatch_settings
  for select to anon, authenticated using (true);
create policy "Riders and admins can read their offers" on public.rider_order_offers
  for select to authenticated using (rider_id = (select auth.uid()) and public.is_rider() or public.is_platform_admin());
create policy "Riders and admins can read wallet ledger" on public.rider_wallet_transactions
  for select to authenticated using (rider_id = (select auth.uid()) and public.is_rider() or public.is_platform_admin());
create policy "Riders and admins can read withdrawal requests" on public.rider_withdrawal_requests
  for select to authenticated using (rider_id = (select auth.uid()) and public.is_rider() or public.is_platform_admin());
revoke all on public.rider_profiles, public.rider_dispatch_settings, public.rider_order_offers,
  public.rider_wallet_transactions, public.rider_withdrawal_requests from anon, authenticated;
grant select on public.rider_profiles, public.rider_dispatch_settings, public.rider_order_offers,
  public.rider_wallet_transactions, public.rider_withdrawal_requests to authenticated;
grant select on public.rider_dispatch_settings to anon;
grant insert, update on public.rider_profiles to authenticated;
grant insert on public.rider_withdrawal_requests to authenticated;

create or replace function public.set_rider_dispatch_settings(p_offer_timeout_seconds integer,p_max_offer_distance_km numeric,p_delivery_base_fee_rwf bigint)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Only admins can update delivery settings'; end if;
  if p_offer_timeout_seconds not between 15 and 600 or p_max_offer_distance_km not between 1 and 100
     or p_delivery_base_fee_rwf not between 0 and 100000 then raise exception 'Delivery settings are outside allowed limits'; end if;
  update public.rider_dispatch_settings set offer_timeout_seconds=p_offer_timeout_seconds,
    max_offer_distance_km=p_max_offer_distance_km,delivery_base_fee_rwf=p_delivery_base_fee_rwf,updated_at=now() where singleton;
end $$;

create or replace function public.apply_admin_delivery_fee()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_fee bigint;
begin
  select delivery_base_fee_rwf into v_fee from public.rider_dispatch_settings where singleton;
  new.delivery_fee_rwf := coalesce(v_fee,new.delivery_fee_rwf,0);
  new.total_price_rwf := new.items_subtotal_rwf + new.delivery_fee_rwf;
  return new;
end $$;
drop trigger if exists trg_apply_admin_delivery_fee on public.orders;
create trigger trg_apply_admin_delivery_fee before insert on public.orders for each row execute function public.apply_admin_delivery_fee();

create or replace function public.set_rider_availability(p_active boolean, p_latitude double precision, p_longitude double precision)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_rider() then raise exception 'Only approved riders can go online'; end if;
  if p_active and (p_latitude is null or p_longitude is null) then raise exception 'Location is required to go online'; end if;
  insert into public.rider_profiles(user_id,is_active,latitude,longitude,location_updated_at,updated_at)
  values ((select auth.uid()),p_active,p_latitude,p_longitude,case when p_active then now() else null end,now())
  on conflict (user_id) do update set is_active=excluded.is_active, latitude=excluded.latitude,
    longitude=excluded.longitude, location_updated_at=excluded.location_updated_at, updated_at=now();
end $$;

-- Active riders call this while foregrounded. One live offer per order is sent at a time;
-- after the configured timeout or a decline the next nearest eligible rider receives it.
create or replace function public.refresh_rider_order_offers()
returns integer language plpgsql security definer set search_path = '' as $$
declare v_order record; v_rider record; v_timeout integer; v_max_km numeric; v_created integer := 0; v_dist double precision;
begin
  if not public.is_rider() then raise exception 'Only approved riders may refresh dispatch offers'; end if;
  select offer_timeout_seconds,max_offer_distance_km into v_timeout,v_max_km from public.rider_dispatch_settings where singleton;
  update public.rider_order_offers set state='expired',responded_at=now()
   where state='offered' and expires_at <= now();
  for v_order in
    select o.id,o.shop_id,s.latitude as shop_lat,s.longitude as shop_lng
    from public.orders o join public.shops s on s.id=o.shop_id
    where o.rider_id is null and o.status in ('accepted','preparing')
      and not exists (select 1 from public.rider_order_offers x where x.order_id=o.id and x.state='offered' and x.expires_at>now())
    order by o.created_at
    for update of o skip locked
  loop
    select rp.user_id, (6371 * acos(least(1, greatest(-1,
      cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
      + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude)))))) as distance_km
    into v_rider
    from public.rider_profiles rp
    where rp.is_active
      and rp.latitude is not null and rp.longitude is not null
      and rp.location_updated_at > now() - interval '2 minutes'
      and not exists (select 1 from public.rider_order_offers x where x.order_id=v_order.id and x.rider_id=rp.user_id)
      and (6371 * acos(least(1, greatest(-1,
        cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
        + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude)))))) <= v_max_km
    order by distance_km limit 1;
    if v_rider.user_id is not null then
      insert into public.rider_order_offers(order_id,rider_id,expires_at) values (v_order.id,v_rider.user_id,now()+make_interval(secs=>v_timeout))
      on conflict(order_id,rider_id) do update set state='offered',offered_at=now(),expires_at=excluded.expires_at,responded_at=null
      where rider_order_offers.state='expired';
      if found then v_created := v_created + 1; end if;
    end if;
  end loop;
  return v_created;
end $$;

create or replace function public.accept_rider_order_offer(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_status public.order_status;
begin
  if not public.is_rider() then raise exception 'Only approved riders can accept deliveries'; end if;
  perform 1 from public.orders where id=p_order_id for update;
  select status into v_status from public.orders where id=p_order_id and rider_id is null;
  if v_status not in ('accepted','preparing') then raise exception 'This delivery has already been assigned or is unavailable'; end if;
  update public.rider_order_offers set state='accepted',responded_at=now()
   where order_id=p_order_id and rider_id=v_uid and state='offered' and expires_at>now();
  if not found then raise exception 'This offer has expired'; end if;
  update public.orders set rider_id=v_uid,status='rider_assigned',updated_at=now() where id=p_order_id and rider_id is null;
  if not found then raise exception 'Another rider accepted this delivery first'; end if;
  update public.rider_order_offers set state='superseded',responded_at=now() where order_id=p_order_id and rider_id<>v_uid and state='offered';
end $$;

create or replace function public.decline_rider_order_offer(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_rider() then raise exception 'Only approved riders can decline offers'; end if;
  update public.rider_order_offers set state='declined',responded_at=now()
   where order_id=p_order_id and rider_id=(select auth.uid()) and state='offered' and expires_at>now();
  if not found then raise exception 'This offer is no longer available'; end if;
end $$;

create or replace function public.advance_rider_order(p_order_id uuid,p_next_status public.order_status)
returns void language plpgsql security definer set search_path = '' as $$
declare v_status public.order_status;
begin
  if not public.is_rider() then raise exception 'Only approved riders can update delivery progress'; end if;
  select status into v_status from public.orders where id=p_order_id and rider_id=(select auth.uid()) for update;
  if v_status is null then raise exception 'This order is not assigned to your account'; end if;
  if not ((v_status='rider_assigned' and p_next_status='picked_up') or (v_status='picked_up' and p_next_status='delivered')) then
    raise exception 'Invalid delivery progress change';
  end if;
  update public.orders set status=p_next_status,updated_at=now() where id=p_order_id and rider_id=(select auth.uid());
end $$;

-- Earlier hardening migration referenced a nonexistent total_rwf column. Replace it with
-- the actual total_price_rwf column so delivery progress can be updated safely.
create or replace function public.enforce_order_update_permissions()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid());
begin
  if v_uid is null or public.is_platform_admin() then return new; end if;
  if public.is_shop_manager(old.shop_id) then
    if new.customer_id is distinct from old.customer_id or new.shop_id is distinct from old.shop_id
      or new.order_number is distinct from old.order_number or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
      or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf or new.total_price_rwf is distinct from old.total_price_rwf then
      raise exception 'Immutable order financial/identity fields cannot be modified directly';
    end if;
    return new;
  end if;
  if public.is_rider() and (old.rider_id=v_uid or (old.rider_id is null and new.rider_id=v_uid)) then
    if new.payment_status is distinct from old.payment_status or new.total_price_rwf is distinct from old.total_price_rwf
      or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
      or new.shop_id is distinct from old.shop_id or new.customer_id is distinct from old.customer_id
      or new.order_number is distinct from old.order_number or new.customer_name is distinct from old.customer_name
      or new.customer_phone is distinct from old.customer_phone or new.delivery_address is distinct from old.delivery_address
      or new.delivery_latitude is distinct from old.delivery_latitude or new.delivery_longitude is distinct from old.delivery_longitude
      or new.rider_id is distinct from v_uid or new.payment_reference is distinct from old.payment_reference
      or new.payment_proof_path is distinct from old.payment_proof_path or new.notes is distinct from old.notes then
      raise exception 'Riders cannot modify customer, order, payment, or financial details';
    end if;
    if new.status is distinct from old.status and not ((old.status='rider_assigned' and new.status='picked_up') or (old.status='picked_up' and new.status='delivered')) then
      raise exception 'Invalid delivery status transition for rider';
    end if;
    return new;
  end if;
  if old.customer_id=v_uid then
    if new.payment_status is distinct from old.payment_status or new.payment_reference is distinct from old.payment_reference
      or new.payment_proof_path is distinct from old.payment_proof_path or new.total_price_rwf is distinct from old.total_price_rwf
      or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
      or new.shop_id is distinct from old.shop_id or new.customer_id is distinct from old.customer_id
      or new.rider_id is distinct from old.rider_id or new.order_number is distinct from old.order_number then
      raise exception 'Customers cannot modify protected order or payment fields directly';
    end if;
    if new.status is distinct from old.status and not ((old.status='received' and new.status='cancelled') or (old.status='picked_up' and new.status='delivered')) then
      raise exception 'Invalid order status transition for customer';
    end if;
    return new;
  end if;
  raise exception 'Permission denied to update this order';
end $$;

create or replace function public.request_rider_withdrawal(p_amount_rwf bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := (select auth.uid()); v_balance bigint; v_id uuid;
begin
  if not public.is_rider() then raise exception 'Only approved riders can request a withdrawal'; end if;
  if p_amount_rwf is null or p_amount_rwf <= 0 then raise exception 'Enter a valid withdrawal amount'; end if;
  perform 1 from public.rider_profiles where user_id=v_uid for update;
  select coalesce(sum(case when direction='credit' then amount_rwf else -amount_rwf end),0) into v_balance from public.rider_wallet_transactions where rider_id=v_uid;
  select v_balance-coalesce(sum(amount_rwf),0) into v_balance from public.rider_withdrawal_requests where rider_id=v_uid and status='pending';
  if p_amount_rwf > v_balance then raise exception 'Withdrawal exceeds your available balance'; end if;
  insert into public.rider_withdrawal_requests(rider_id,amount_rwf) values(v_uid,p_amount_rwf) returning id into v_id;
  return v_id;
end $$;

create or replace function public.rate_completed_delivery(p_order_id uuid,p_rating integer,p_review text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_status public.order_status;
begin
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5 stars'; end if;
  select status into v_status from public.orders where id=p_order_id and customer_id=(select auth.uid()) and rider_id is not null for update;
  if v_status not in ('picked_up','delivered') then raise exception 'Only an order that reached delivery can be confirmed'; end if;
  update public.orders set status='delivered',completed_by_customer=true,rider_rating=p_rating,
    rider_review=nullif(trim(p_review),''),updated_at=now()
    where id=p_order_id and customer_id=(select auth.uid());
  if not found then raise exception 'Only your delivered order can receive a rider rating'; end if;
end $$;

create or replace function public.review_rider_withdrawal(p_request_id uuid,p_approve boolean,p_admin_note text default null,p_transaction_reference text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_request public.rider_withdrawal_requests%rowtype;
begin
  if not public.is_platform_admin() then raise exception 'Only admins can review withdrawal requests'; end if;
  if p_approve and nullif(trim(p_transaction_reference),'') is null then
    raise exception 'Enter the real mobile money transaction reference before approval';
  end if;
  select * into v_request from public.rider_withdrawal_requests where id=p_request_id for update;
  if v_request.id is null or v_request.status <> 'pending' then raise exception 'Pending withdrawal request was not found'; end if;
  if p_approve then
    update public.rider_withdrawal_requests set status='approved',admin_note=nullif(trim(p_admin_note),''),transaction_reference=nullif(trim(p_transaction_reference),''),reviewed_by=(select auth.uid()),reviewed_at=now() where id=p_request_id;
    insert into public.rider_wallet_transactions(rider_id,withdrawal_id,direction,amount_rwf,description)
      values(v_request.rider_id,p_request_id,'debit',v_request.amount_rwf,'Approved withdrawal');
  else
    update public.rider_withdrawal_requests set status='rejected',admin_note=nullif(trim(p_admin_note),''),reviewed_by=(select auth.uid()),reviewed_at=now() where id=p_request_id;
  end if;
end $$;

create or replace function public.credit_rider_after_delivery()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status='delivered' and old.status is distinct from new.status and new.rider_id is not null and new.delivery_fee_rwf>0 then
    insert into public.rider_wallet_transactions(rider_id,order_id,direction,amount_rwf,description)
      values(new.rider_id,new.id,'credit',new.delivery_fee_rwf,'Completed delivery '||new.order_number)
      on conflict (order_id) where order_id is not null do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_credit_rider_after_delivery on public.orders;
create trigger trg_credit_rider_after_delivery after update of status on public.orders for each row execute function public.credit_rider_after_delivery();

create or replace function public.close_order_offers_on_assignment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.rider_id is null and new.rider_id is not null then
    update public.rider_order_offers set state='superseded',responded_at=now()
      where order_id=new.id and state='offered';
  end if;
  return new;
end $$;
drop trigger if exists trg_close_order_offers_on_assignment on public.orders;
create trigger trg_close_order_offers_on_assignment after update of rider_id on public.orders for each row execute function public.close_order_offers_on_assignment();

revoke all on function public.set_rider_availability(boolean,double precision,double precision) from public;
revoke all on function public.refresh_rider_order_offers() from public;
revoke all on function public.accept_rider_order_offer(uuid) from public;
revoke all on function public.decline_rider_order_offer(uuid) from public;
revoke all on function public.advance_rider_order(uuid,public.order_status) from public;
revoke all on function public.request_rider_withdrawal(bigint) from public;
revoke all on function public.rate_completed_delivery(uuid,integer,text) from public;
revoke all on function public.review_rider_withdrawal(uuid,boolean,text,text) from public;
revoke all on function public.set_rider_dispatch_settings(integer,numeric,bigint) from public;
grant execute on function public.set_rider_availability(boolean,double precision,double precision) to authenticated;
grant execute on function public.refresh_rider_order_offers() to authenticated;
grant execute on function public.accept_rider_order_offer(uuid) to authenticated;
grant execute on function public.decline_rider_order_offer(uuid) to authenticated;
grant execute on function public.advance_rider_order(uuid,public.order_status) to authenticated;
grant execute on function public.request_rider_withdrawal(bigint) to authenticated;
grant execute on function public.rate_completed_delivery(uuid,integer,text) to authenticated;
grant execute on function public.review_rider_withdrawal(uuid,boolean,text,text) to authenticated;
grant execute on function public.set_rider_dispatch_settings(integer,numeric,bigint) to authenticated;
