-- Start dispatch as soon as an order is created (or a rider comes online).
-- Preserve the existing nearest-first, fresh-location and distance rules.
do $$
declare v_definition text;
begin
  v_definition := pg_get_functiondef('public.refresh_rider_order_offers()'::regprocedure);
  if position('o.status in (''accepted'',''preparing'')' in v_definition) > 0 then
    v_definition := replace(v_definition,
      'o.status in (''accepted'',''preparing'')',
      'o.status in (''received'',''accepted'',''preparing'')');
  end if;
  if position('if not public.is_rider() then raise exception ''Only approved riders may refresh dispatch offers''; end if;' in v_definition) > 0 then
    v_definition := replace(v_definition,
      'if not public.is_rider() then raise exception ''Only approved riders may refresh dispatch offers''; end if;',
      'if (select auth.uid()) is not null and not public.is_rider() then raise exception ''Only approved riders may refresh dispatch offers''; end if;');
  end if;
  execute v_definition;

  v_definition := pg_get_functiondef('public.accept_rider_order_offer(uuid)'::regprocedure);
  v_definition := replace(v_definition,
    'v_status not in (''accepted'',''preparing'')',
    'v_status not in (''received'',''accepted'',''preparing'')');
  execute v_definition;
end $$;

create or replace function public.dispatch_orders_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('received','accepted','preparing') and new.rider_id is null then
    perform public.refresh_rider_order_offers();
  elsif new.status in ('cancelled','delivered') or new.rider_id is not null then
    update public.rider_order_offers
      set state = 'superseded', responded_at = coalesce(responded_at, now())
      where order_id = new.id and state = 'offered';
  end if;
  return new;
end $$;
drop trigger if exists trg_dispatch_orders_after_change on public.orders;
create trigger trg_dispatch_orders_after_change
  after insert or update of status, rider_id on public.orders
  for each row execute function public.dispatch_orders_after_change();

create or replace function public.dispatch_orders_when_rider_comes_online()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_active and (
    tg_op = 'INSERT'
    or not old.is_active
    or old.location_updated_at is null
    or old.location_updated_at <= now() - interval '2 minutes'
  ) then
    perform public.refresh_rider_order_offers();
  end if;
  return new;
end $$;
drop trigger if exists trg_dispatch_orders_when_rider_comes_online on public.rider_profiles;
create trigger trg_dispatch_orders_when_rider_comes_online
  after insert or update of is_active, location_updated_at on public.rider_profiles
  for each row execute function public.dispatch_orders_when_rider_comes_online();

-- Always return the assigned rider id for the order owner, even if rider
-- application metadata is incomplete. That keeps the delivery confirmation
-- action available and gives the customer a useful fallback label.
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
  where o.customer_id = (select auth.uid())
    and assigned.rider_id is not null
    and o.id = any(coalesce(p_order_ids, array[]::uuid[]));
$$;
revoke all on function public.get_customer_order_rider_details(uuid[]) from public, anon;
grant execute on function public.get_customer_order_rider_details(uuid[]) to authenticated;
