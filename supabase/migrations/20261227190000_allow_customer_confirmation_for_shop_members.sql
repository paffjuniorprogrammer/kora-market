-- A user may be both a shop manager and the customer on an order. Let the
-- customer-specific validation below handle their own order before applying
-- the shop-manager restrictions. This keeps the delivery confirmation RPC
-- usable without granting shop staff access to another customer's fields.
create or replace function public.enforce_order_update_permissions()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null or public.is_platform_admin() then
    return new;
  end if;

  -- Customer ownership takes precedence when the same account also manages
  -- the shop. Customer updates remain limited to cancellation, confirmation,
  -- and rating fields under the checks below.
  if old.customer_id = v_uid then
    if new.payment_status is distinct from old.payment_status
       or new.payment_reference is distinct from old.payment_reference
       or new.payment_proof_path is distinct from old.payment_proof_path
       or new.total_price_rwf is distinct from old.total_price_rwf
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.shop_id is distinct from old.shop_id
       or new.customer_id is distinct from old.customer_id
       or new.rider_id is distinct from old.rider_id
       or new.order_number is distinct from old.order_number then
      raise exception 'Customers cannot modify protected order or payment fields';
    end if;

    if new.status is distinct from old.status and not (
      old.status = 'received' and new.status = 'cancelled'
    ) then
      raise exception 'Only a received order can be cancelled by its customer';
    end if;

    if new.completed_by_customer is distinct from old.completed_by_customer and not (
      old.completed_by_customer = false
      and new.completed_by_customer = true
      and old.status = 'delivered'
      and old.payment_status = 'paid'
      and old.rider_id is not null
    ) then
      raise exception 'Confirm delivery only after the rider marks a paid order delivered';
    end if;
    if (new.rider_rating is distinct from old.rider_rating or new.rider_review is distinct from old.rider_review)
       and not (old.status = 'delivered' and old.payment_status = 'paid' and old.rider_id is not null) then
      raise exception 'Only a paid, delivered order can receive a rider rating';
    end if;
    return new;
  end if;

  if public.is_shop_manager(old.shop_id) then
    if new.customer_id is distinct from old.customer_id
       or new.shop_id is distinct from old.shop_id
       or new.order_number is distinct from old.order_number
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.total_price_rwf is distinct from old.total_price_rwf
       or new.rider_id is distinct from old.rider_id
       or new.payment_reference is distinct from old.payment_reference
       or new.payment_proof_path is distinct from old.payment_proof_path
       or new.completed_by_customer is distinct from old.completed_by_customer
       or new.rider_rating is distinct from old.rider_rating
       or new.rider_review is distinct from old.rider_review then
      raise exception 'Shop staff cannot modify customer confirmation, rider assignment, or order financial details';
    end if;

    if new.status is distinct from old.status and not (
      (old.status = 'received' and new.status in ('accepted', 'preparing'))
      or (old.status = 'accepted' and new.status = 'preparing')
    ) then
      raise exception 'Invalid order status transition for shop staff';
    end if;

    if new.payment_status is distinct from old.payment_status and not (
      (new.payment_status = 'paid' and exists (
        select 1 from public.order_payment_proofs proof
        where proof.order_id = old.id and proof.review_status = 'verified'
      ))
      or (new.payment_status = 'not_paid' and exists (
        select 1 from public.order_payment_proofs proof
        where proof.order_id = old.id and proof.review_status = 'rejected'
      ))
    ) then
      raise exception 'Payment status must be changed by reviewing a customer payment proof';
    end if;
    return new;
  end if;

  if public.is_rider() and (old.rider_id = v_uid or new.rider_id = v_uid) then
    if new.payment_status is distinct from old.payment_status
       or new.total_price_rwf is distinct from old.total_price_rwf
       or new.items_subtotal_rwf is distinct from old.items_subtotal_rwf
       or new.delivery_fee_rwf is distinct from old.delivery_fee_rwf
       or new.shop_id is distinct from old.shop_id
       or new.customer_id is distinct from old.customer_id
       or new.order_number is distinct from old.order_number
       or new.customer_name is distinct from old.customer_name
       or new.customer_phone is distinct from old.customer_phone
       or new.delivery_address is distinct from old.delivery_address
       or new.delivery_latitude is distinct from old.delivery_latitude
       or new.delivery_longitude is distinct from old.delivery_longitude
       or new.payment_reference is distinct from old.payment_reference
       or new.payment_proof_path is distinct from old.payment_proof_path
       or new.notes is distinct from old.notes
       or new.completed_by_customer is distinct from old.completed_by_customer
       or new.rider_rating is distinct from old.rider_rating
       or new.rider_review is distinct from old.rider_review then
      raise exception 'Riders cannot modify customer, payment, financial, or customer-confirmation details';
    end if;

    if old.rider_id is null then
      if new.rider_id is distinct from v_uid
         or new.status <> 'rider_assigned'
         or not exists (
           select 1 from public.rider_order_offers offer
           where offer.order_id = old.id and offer.rider_id = v_uid
             and offer.state = 'accepted' and offer.expires_at > now()
         ) then
        raise exception 'Accept an active rider offer to claim this order';
      end if;
    else
      if new.rider_id is distinct from old.rider_id then
        raise exception 'Rider assignment cannot be changed by a rider';
      end if;
      if new.status is distinct from old.status and not (
        (old.status = 'rider_assigned' and new.status = 'picked_up')
        or (old.status = 'picked_up' and new.status = 'delivered')
      ) then
        raise exception 'Invalid delivery status transition for rider';
      end if;
    end if;
    return new;
  end if;

  raise exception 'Permission denied to update this order';
end;
$$;
