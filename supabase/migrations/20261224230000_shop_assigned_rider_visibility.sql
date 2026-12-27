-- The customer and the shop that owns an order may read its assigned rider.
-- Admin access remains available; unrelated accounts receive no rows.
create or replace function public.get_customer_order_rider_details(p_order_ids uuid[])
returns table(order_id uuid, rider_id uuid, rider_name text, rider_phone text, motorcycle_plate text)
language sql stable security definer set search_path = '' as $$
  select o.id, assigned.rider_id,
    coalesce(rider.full_name, 'Assigned rider'),
    coalesce(rider.phone, ''),
    coalesce(rider.motorcycle_plate, '')
  from public.orders o
  cross join lateral (
    select coalesce(o.rider_id, (
      select offer.rider_id
      from public.rider_order_offers offer
      where offer.order_id = o.id and offer.state = 'accepted'
      order by offer.responded_at desc nulls last, offer.offered_at desc
      limit 1
    )) as rider_id
  ) assigned
  left join public.rider_applications rider on rider.user_id = assigned.rider_id
  where o.id = any(coalesce(p_order_ids, array[]::uuid[]))
    and assigned.rider_id is not null
    and (
      o.customer_id = (select auth.uid())
      or public.is_shop_manager(o.shop_id)
      or public.is_platform_admin()
    );
$$;
revoke all on function public.get_customer_order_rider_details(uuid[]) from public, anon;
grant execute on function public.get_customer_order_rider_details(uuid[]) to authenticated;
