-- Order and rider-profile triggers run as trusted database code. They need to
-- refresh offers even though the JWT belongs to a customer or a new rider.
-- Direct calls from clients remain restricted to approved riders.
do $$
declare
  v_definition text;
begin
  v_definition := pg_get_functiondef('public.refresh_rider_order_offers()'::regprocedure);
  v_definition := replace(
    v_definition,
    'if (select auth.uid()) is not null and not public.is_rider() then raise exception ''Only approved riders may refresh dispatch offers''; end if;',
    'if not public.is_rider() and coalesce(current_setting(''kora.internal_dispatch'', true), '''') <> ''on'' then raise exception ''Only approved riders may refresh dispatch offers''; end if;'
  );
  v_definition := replace(
    v_definition,
    'if not public.is_rider() then raise exception ''Only approved riders may refresh dispatch offers''; end if;',
    'if not public.is_rider() and coalesce(current_setting(''kora.internal_dispatch'', true), '''') <> ''on'' then raise exception ''Only approved riders may refresh dispatch offers''; end if;'
  );
  execute v_definition;
end $$;

create or replace function public.dispatch_orders_after_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status in ('received','accepted','preparing') and new.rider_id is null then
    perform pg_catalog.set_config('kora.internal_dispatch', 'on', true);
    perform public.refresh_rider_order_offers();
    perform pg_catalog.set_config('kora.internal_dispatch', '', true);
  elsif new.status in ('cancelled','delivered') or new.rider_id is not null then
    update public.rider_order_offers
      set state = 'superseded', responded_at = coalesce(responded_at, now())
      where order_id = new.id and state = 'offered';
  end if;
  return new;
end $$;

create or replace function public.dispatch_orders_when_rider_comes_online()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.is_active and (
    tg_op = 'INSERT'
    or not old.is_active
    or old.location_updated_at is null
    or old.location_updated_at <= now() - interval '2 minutes'
  ) then
    perform pg_catalog.set_config('kora.internal_dispatch', 'on', true);
    perform public.refresh_rider_order_offers();
    perform pg_catalog.set_config('kora.internal_dispatch', '', true);
  end if;
  return new;
end $$;
