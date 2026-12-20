-- Give each eligible rider one minute to accept before dispatch advances to
-- the next nearest rider. The existing dispatcher continues to serialize one
-- live offer per order.
alter table public.rider_dispatch_settings
  alter column offer_timeout_seconds set default 60;

update public.rider_dispatch_settings
set offer_timeout_seconds = 60,
    updated_at = now()
where singleton;
