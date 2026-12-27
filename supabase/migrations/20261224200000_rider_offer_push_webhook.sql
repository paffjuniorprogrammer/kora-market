-- Track server push dispatches so a Database Webhook can claim an offer once.
alter table public.rider_order_offers
  add column if not exists push_sent_at timestamptz;
