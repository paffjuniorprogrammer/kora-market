-- Table privileges are required in addition to the row-level security policies.
-- RLS continues to limit each authenticated user to the rows allowed by policy.
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select on public.order_status_logs to authenticated;
grant select on public.order_payment_proofs to authenticated;
