-- Show only the assigned rider details to the customer who owns the order.
create or replace function public.get_customer_order_rider_details(p_order_ids uuid[])
returns table(order_id uuid, rider_id uuid, rider_name text, rider_phone text, motorcycle_plate text)
language sql stable security definer set search_path = '' as $$
  select o.id, o.rider_id, ra.full_name, ra.phone, ra.motorcycle_plate
  from public.orders o
  join public.rider_applications ra on ra.user_id = o.rider_id and ra.status = 'approved'
  where o.customer_id = (select auth.uid())
    and o.rider_id is not null
    and o.id = any(coalesce(p_order_ids, array[]::uuid[]));
$$;
revoke all on function public.get_customer_order_rider_details(uuid[]) from public, anon;
grant execute on function public.get_customer_order_rider_details(uuid[]) to authenticated;

-- Rider arrival alone does not release the delivery fee. The customer must
-- confirm receipt, and the order must be paid and assigned to a rider.
create or replace function public.rate_completed_delivery(p_order_id uuid,p_rating integer,p_review text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare v_status public.order_status; v_payment_status public.order_payment_status; v_rider_id uuid; v_completed boolean;
begin
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5 stars'; end if;
  select status, payment_status, rider_id, completed_by_customer
    into v_status, v_payment_status, v_rider_id, v_completed
    from public.orders where id=p_order_id and customer_id=(select auth.uid()) for update;
  if not found then raise exception 'Order not found'; end if;
  if v_rider_id is null then raise exception 'A rider must be assigned before confirming delivery'; end if;
  if v_payment_status <> 'paid' then raise exception 'Payment must be confirmed before releasing rider earnings'; end if;
  if v_status <> 'delivered' then raise exception 'Confirm receipt after the rider marks the order delivered'; end if;
  if v_completed then
    update public.orders set rider_rating=p_rating,rider_review=nullif(trim(p_review),''),updated_at=now()
      where id=p_order_id and customer_id=(select auth.uid());
    return;
  end if;
  update public.orders set completed_by_customer=true,rider_rating=p_rating,
    rider_review=nullif(trim(p_review),''),updated_at=now()
    where id=p_order_id and customer_id=(select auth.uid());
end $$;
revoke all on function public.rate_completed_delivery(uuid,integer,text) from public, anon;
grant execute on function public.rate_completed_delivery(uuid,integer,text) to authenticated;

create or replace function public.credit_rider_after_delivery()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status='delivered' and new.payment_status='paid' and new.completed_by_customer
     and new.rider_id is not null and new.delivery_fee_rwf>0
     and (old.status is distinct from new.status or old.payment_status is distinct from new.payment_status
       or old.completed_by_customer is distinct from new.completed_by_customer) then
    insert into public.rider_wallet_transactions(rider_id,order_id,direction,amount_rwf,description)
      values(new.rider_id,new.id,'credit',new.delivery_fee_rwf,'Completed delivery '||new.order_number)
      on conflict (order_id) where order_id is not null do nothing;
  end if;
  return new;
end $$;
drop trigger if exists trg_credit_rider_after_delivery on public.orders;
create trigger trg_credit_rider_after_delivery
  after update of status, payment_status, completed_by_customer on public.orders
  for each row execute function public.credit_rider_after_delivery();

-- Keep trying the nearest eligible rider until someone accepts. Once each
-- currently online rider has had a one-minute offer, cycle through them again.
create or replace function public.refresh_rider_order_offers()
returns integer language plpgsql security definer set search_path = '' as $$
declare v_order record; v_rider record; v_timeout integer; v_max_km numeric; v_created integer := 0;
begin
  if not public.is_rider() then raise exception 'Only approved riders may refresh dispatch offers'; end if;
  select offer_timeout_seconds,max_offer_distance_km into v_timeout,v_max_km
    from public.rider_dispatch_settings where singleton;
  update public.rider_order_offers set state='expired',responded_at=now()
    where state='offered' and expires_at<=now();

  for v_order in
    select o.id,o.shop_id,s.latitude as shop_lat,s.longitude as shop_lng
    from public.orders o join public.shops s on s.id=o.shop_id
    where o.rider_id is null and o.status in ('accepted','preparing')
      and s.latitude is not null and s.longitude is not null
      and not exists (select 1 from public.rider_order_offers x where x.order_id=o.id and x.state='offered' and x.expires_at>now())
    order by o.created_at for update of o skip locked
  loop
    select rp.user_id,
      (6371 * acos(least(1,greatest(-1,
        cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
        + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude)))))) as distance_km
      into v_rider
    from public.rider_profiles rp
    where rp.is_active and rp.latitude is not null and rp.longitude is not null
      and rp.location_updated_at>now()-interval '2 minutes'
      and not exists (select 1 from public.rider_order_offers x where x.order_id=v_order.id and x.rider_id=rp.user_id)
      and (6371 * acos(least(1,greatest(-1,
        cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
        + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude))))))<=v_max_km
    order by distance_km limit 1;

    if v_rider.user_id is null then
      update public.rider_order_offers set state='superseded'
        where order_id=v_order.id and state in ('expired','declined');
      select rp.user_id,
        (6371 * acos(least(1,greatest(-1,
          cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
          + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude)))))) as distance_km
        into v_rider
      from public.rider_profiles rp
      where rp.is_active and rp.latitude is not null and rp.longitude is not null
        and rp.location_updated_at>now()-interval '2 minutes'
        and not exists (select 1 from public.rider_order_offers x where x.order_id=v_order.id and x.rider_id=rp.user_id and x.state in ('offered','accepted'))
        and (6371 * acos(least(1,greatest(-1,
          cos(radians(v_order.shop_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_order.shop_lng))
          + sin(radians(v_order.shop_lat))*sin(radians(rp.latitude))))))<=v_max_km
      order by distance_km limit 1;
    end if;

    if v_rider.user_id is not null then
      insert into public.rider_order_offers(order_id,rider_id,expires_at)
        values(v_order.id,v_rider.user_id,now()+make_interval(secs=>v_timeout))
      on conflict(order_id,rider_id) do update
        set state='offered',offered_at=now(),expires_at=excluded.expires_at,responded_at=null
        where rider_order_offers.state in ('expired','declined','superseded');
      if found then v_created:=v_created+1; end if;
    end if;
  end loop;
  return v_created;
end $$;
revoke all on function public.refresh_rider_order_offers() from public, anon;
grant execute on function public.refresh_rider_order_offers() to authenticated;
