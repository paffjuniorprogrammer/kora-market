-- Keep customer rider details available for orders assigned by dispatch or
-- admin tools, including older delivered orders whose rider_id was cleared.
update public.orders o
set rider_id = (
      select offer.rider_id
      from public.rider_order_offers offer
      where offer.order_id = o.id
        and offer.state = 'accepted'
      order by offer.responded_at desc nulls last, offer.offered_at desc
      limit 1
    ),
    updated_at = now()
where o.rider_id is null
  and exists (
    select 1
    from public.rider_order_offers offer
    where offer.order_id = o.id and offer.state = 'accepted'
  );

create or replace function public.get_customer_order_rider_details(p_order_ids uuid[])
returns table(order_id uuid, rider_id uuid, rider_name text, rider_phone text, motorcycle_plate text)
language sql stable security definer set search_path = '' as $$
  select o.id, rider.user_id, rider.full_name, rider.phone, rider.motorcycle_plate
  from public.orders o
  join public.rider_applications rider on rider.user_id = coalesce(
    o.rider_id,
    (
      select offer.rider_id
      from public.rider_order_offers offer
      where offer.order_id = o.id and offer.state = 'accepted'
      order by offer.responded_at desc nulls last, offer.offered_at desc
      limit 1
    )
  )
  where o.customer_id = (select auth.uid())
    and o.id = any(coalesce(p_order_ids, array[]::uuid[]));
$$;

revoke all on function public.get_customer_order_rider_details(uuid[]) from public, anon;
grant execute on function public.get_customer_order_rider_details(uuid[]) to authenticated;
