-- Persist manual dispatches made from the platform admin dashboard.
create or replace function public.admin_assign_order_rider(p_order_id uuid, p_rider_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status public.order_status;
begin
  if not public.is_platform_admin() then
    raise exception 'Only platform admins can manually assign riders';
  end if;

  if not exists (
    select 1 from public.rider_applications
    where user_id = p_rider_id and status = 'approved'
  ) then
    raise exception 'Choose an approved rider';
  end if;

  select status into v_status
  from public.orders
  where id = p_order_id
  for update;
  if not found then
    raise exception 'Order not found';
  end if;
  if v_status in ('delivered', 'cancelled') then
    raise exception 'A completed or cancelled order cannot be assigned';
  end if;

  update public.orders
  set rider_id = p_rider_id,
      status = 'rider_assigned',
      updated_at = now()
  where id = p_order_id;
end;
$$;

revoke all on function public.admin_assign_order_rider(uuid, uuid) from public, anon;
grant execute on function public.admin_assign_order_rider(uuid, uuid) to authenticated;
