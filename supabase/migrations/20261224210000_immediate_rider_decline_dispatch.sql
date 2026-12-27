-- A rider's decline immediately advances the order to the next eligible rider.
create or replace function public.decline_rider_order_offer(p_order_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_rider() then raise exception 'Only approved riders can decline offers'; end if;
  update public.rider_order_offers
  set state = 'declined', responded_at = now()
  where order_id = p_order_id
    and rider_id = (select auth.uid())
    and state = 'offered'
    and expires_at > now();
  if not found then raise exception 'This offer is no longer available'; end if;

  -- The dispatcher excludes this rider and offers the order to the next one
  -- in this same transaction instead of waiting for the offer timeout.
  perform public.refresh_rider_order_offers();
end $$;
revoke all on function public.decline_rider_order_offer(uuid) from public, anon;
grant execute on function public.decline_rider_order_offer(uuid) to authenticated;
