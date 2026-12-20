-- Keep dispatching unassigned orders even when a shop has not saved GPS.
-- Use the customer's delivery coordinates as a matching fallback; if those
-- are missing too, offer to the next recently active rider so they can call.
create or replace function public.refresh_rider_order_offers()
returns integer language plpgsql security definer set search_path = '' as $$
declare
  v_order record;
  v_rider record;
  v_timeout integer;
  v_max_km numeric;
  v_created integer := 0;
  v_target_lat double precision;
  v_target_lng double precision;
begin
  if not public.is_rider() then raise exception 'Only approved riders may refresh dispatch offers'; end if;
  select offer_timeout_seconds,max_offer_distance_km into v_timeout,v_max_km
    from public.rider_dispatch_settings where singleton;
  update public.rider_order_offers set state='expired',responded_at=now()
    where state='offered' and expires_at<=now();

  for v_order in
    select o.id,o.shop_id,s.latitude as shop_lat,s.longitude as shop_lng,
      o.delivery_latitude,o.delivery_longitude
    from public.orders o join public.shops s on s.id=o.shop_id
    where o.rider_id is null and o.status in ('accepted','preparing')
      and not exists (select 1 from public.rider_order_offers x where x.order_id=o.id and x.state='offered' and x.expires_at>now())
    order by o.created_at for update of o skip locked
  loop
    if v_order.shop_lat is not null and v_order.shop_lng is not null then
      v_target_lat := v_order.shop_lat;
      v_target_lng := v_order.shop_lng;
    else
      v_target_lat := v_order.delivery_latitude;
      v_target_lng := v_order.delivery_longitude;
    end if;

    -- Prefer a rider who has not yet had this offer. With a target coordinate,
    -- keep the existing nearest-first and maximum-distance rules.
    select rp.user_id into v_rider
    from public.rider_profiles rp
    where rp.is_active and rp.latitude is not null and rp.longitude is not null
      and rp.location_updated_at>now()-interval '2 minutes'
      and not exists (select 1 from public.rider_order_offers x where x.order_id=v_order.id and x.rider_id=rp.user_id)
      and (v_target_lat is null or v_target_lng is null or
        (6371 * acos(least(1,greatest(-1,
          cos(radians(v_target_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_target_lng))
          + sin(radians(v_target_lat))*sin(radians(rp.latitude))))))<=v_max_km)
    order by
      case when v_target_lat is not null and v_target_lng is not null then
        6371 * acos(least(1,greatest(-1,
          cos(radians(v_target_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_target_lng))
          + sin(radians(v_target_lat))*sin(radians(rp.latitude)))))
        else 0 end,
      rp.location_updated_at desc
    limit 1;

    -- Once every active rider has had a turn, cycle expired/declined offers.
    if v_rider.user_id is null then
      update public.rider_order_offers set state='superseded'
        where order_id=v_order.id and state in ('expired','declined');
      select rp.user_id into v_rider
      from public.rider_profiles rp
      where rp.is_active and rp.latitude is not null and rp.longitude is not null
        and rp.location_updated_at>now()-interval '2 minutes'
        and not exists (select 1 from public.rider_order_offers x where x.order_id=v_order.id and x.rider_id=rp.user_id and x.state in ('offered','accepted'))
        and (v_target_lat is null or v_target_lng is null or
          (6371 * acos(least(1,greatest(-1,
            cos(radians(v_target_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_target_lng))
            + sin(radians(v_target_lat))*sin(radians(rp.latitude))))))<=v_max_km)
      order by
        case when v_target_lat is not null and v_target_lng is not null then
          6371 * acos(least(1,greatest(-1,
            cos(radians(v_target_lat))*cos(radians(rp.latitude))*cos(radians(rp.longitude)-radians(v_target_lng))
            + sin(radians(v_target_lat))*sin(radians(rp.latitude)))))
          else 0 end,
        rp.location_updated_at desc
      limit 1;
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
