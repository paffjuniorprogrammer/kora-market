-- A rider app accepts an offer before it can update the order to rider_assigned,
-- then advances rider_assigned -> picked_up -> delivered. Recover accepted offers
-- for older rows whose rider_id was lost by shop-side completion actions.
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
    select 1 from public.rider_order_offers offer
    where offer.order_id = o.id and offer.state = 'accepted'
  );

-- Shops and admins cannot claim delivery completion. The assigned rider must
-- complete the final transition from picked_up while retaining their rider_id.
create or replace function public.require_assigned_rider_to_complete_delivery()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'delivered' and old.status is distinct from 'delivered' then
    if not public.is_rider()
       or old.status <> 'picked_up'
       or old.rider_id is distinct from (select auth.uid())
       or new.rider_id is distinct from old.rider_id then
      raise exception 'Only the assigned rider can mark a picked-up order delivered';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_orders_require_rider_to_complete_delivery on public.orders;
create trigger trg_orders_require_rider_to_complete_delivery
  before update of status on public.orders
  for each row
  execute function public.require_assigned_rider_to_complete_delivery();

-- Keep the assigned rider visible to the customer for historical orders too.
-- The order's rider_id is authoritative; a later application status change
-- should not erase the delivery history.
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
