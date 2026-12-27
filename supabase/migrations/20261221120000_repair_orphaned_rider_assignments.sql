-- Older shop dashboard code could set rider_assigned before any rider_id was
-- selected. Put those orders back into the dispatchable preparing state.
update public.orders
set status = 'preparing', updated_at = now()
where status = 'rider_assigned'
  and rider_id is null;

-- A rider_assigned order must always name the rider who owns the delivery.
do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.orders'::regclass
      and conname = 'orders_rider_assigned_requires_rider'
  ) then
    alter table public.orders
      add constraint orders_rider_assigned_requires_rider
      check (status <> 'rider_assigned' or rider_id is not null);
  end if;
end $$;
