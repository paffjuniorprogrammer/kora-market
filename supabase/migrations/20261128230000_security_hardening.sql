-- Security Hardening Migration
-- Protects sensitive tables against unauthorized browser console / anon API access
-- and enforces strict column-level update rules on orders.

-- 1. Revoke direct anon privileges on all private / sensitive tables
do $$
declare
  v_table text;
  v_private_tables text[] := array[
    'public.profiles',
    'public.user_roles',
    'public.shop_memberships',
    'public.shop_applications',
    'public.shop_application_documents',
    'public.shop_payout_accounts',
    'public.rider_applications',
    'public.rider_application_documents',
    'public.orders',
    'public.order_items',
    'public.order_status_logs',
    'public.order_payment_proofs',
    'public.wholesale_accounts',
    'public.wholesale_repayments'
  ];
begin
  foreach v_table in array v_private_tables loop
    if to_regclass(v_table) is not null then
      execute format('revoke all on table %s from anon;', v_table);
    end if;
  end loop;
end;
$$;

-- 2. Harden order-payment-proofs storage bucket (remove anon access to receipts)
update storage.buckets
set public = false
where id = 'order-payment-proofs';

drop policy if exists "Anyone can view order payment proofs" on storage.objects;
drop policy if exists "Authorized users can view order payment proofs" on storage.objects;

create policy "Authorized users can view order payment proofs"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'order-payment-proofs'
    and (
      split_part(name, '/', 1) = (select auth.uid())::text
      or public.is_platform_admin()
      or exists (
        select 1
        from public.orders as o
        where o.payment_proof_path = storage.objects.name
          and public.is_shop_member(o.shop_id)
      )
    )
  );

-- 3. Prevent customers or riders from tampering with protected order columns via browser console
create or replace function public.enforce_order_update_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  -- Allow postgres / service_role / security definer internal RPCs (when auth.uid() is null in trigger or admin)
  if v_uid is null or public.is_platform_admin() then
    return new;
  end if;

  -- Shop managers can manage their shop's orders
  if public.is_shop_manager(old.shop_id) then
    if new.customer_id is distinct from old.customer_id
       or new.shop_id is distinct from old.shop_id
       or new.order_number is distinct from old.order_number
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.total_rwf is distinct from old.total_rwf then
      raise exception 'Immutable order financial/identity fields cannot be modified directly';
    end if;
    return new;
  end if;

  -- Riders can claim an available order or advance delivery status on their assigned order
  if public.is_rider() and (old.rider_id = v_uid or (old.rider_id is null and new.rider_id = v_uid)) then
    if new.payment_status is distinct from old.payment_status
       or new.total_rwf is distinct from old.total_rwf
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.shop_id is distinct from old.shop_id
       or new.customer_id is distinct from old.customer_id then
      raise exception 'Riders cannot modify order payment or financial fields';
    end if;
    return new;
  end if;

  -- Customers can only cancel their own received order or confirm delivery
  if old.customer_id = v_uid then
    if new.payment_status is distinct from old.payment_status
       or new.payment_reference is distinct from old.payment_reference
       or new.payment_proof_path is distinct from old.payment_proof_path
       or new.total_rwf is distinct from old.total_rwf
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.shop_id is distinct from old.shop_id
       or new.customer_id is distinct from old.customer_id
       or new.rider_id is distinct from old.rider_id
       or new.order_number is distinct from old.order_number then
      raise exception 'Customers cannot modify protected order or payment fields directly';
    end if;

    if new.status is distinct from old.status then
      if not (
        (old.status = 'received' and new.status = 'cancelled')
        or (old.status = 'picked_up' and new.status = 'delivered')
      ) then
        raise exception 'Invalid order status transition for customer';
      end if;
    end if;

    return new;
  end if;

  raise exception 'Permission denied to update this order';
end;
$$;

drop trigger if exists trg_enforce_order_update_permissions on public.orders;

create trigger trg_enforce_order_update_permissions
  before update on public.orders
  for each row
  execute function public.enforce_order_update_permissions();
