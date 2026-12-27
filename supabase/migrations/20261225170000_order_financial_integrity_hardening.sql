-- Keep financial and delivery completion changes behind their validating RPCs.
-- Customers create orders through create_marketplace_order; payment proofs are
-- submitted and reviewed through their respective RPCs.
revoke insert on public.orders from authenticated;
revoke insert, update, delete on public.order_items from authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
revoke insert, update, delete on public.order_payment_proofs from authenticated;
grant select on public.order_payment_proofs to authenticated;

-- Delivery addresses and customer phone numbers are visible only to the
-- assigned rider or the rider with a live offer for that specific order.
drop policy if exists "Riders can view assigned orders or available dispatches" on public.orders;
create policy "Riders can view assigned orders or live offers"
  on public.orders for select to authenticated
  using (
    rider_id = (select auth.uid())
    or public.is_platform_admin()
    or (
      public.is_rider()
      and exists (
        select 1 from public.rider_order_offers offer
        where offer.order_id = orders.id
          and offer.rider_id = (select auth.uid())
          and offer.state = 'offered' and offer.expires_at > now()
      )
    )
  );

drop policy if exists "Assigned riders can update order delivery status" on public.orders;
create policy "Assigned riders can update order delivery status"
  on public.orders for update to authenticated
  using (rider_id = (select auth.uid()) and public.is_rider())
  with check (rider_id = (select auth.uid()) and public.is_rider());

drop policy if exists "Users can view order items for accessible orders" on public.order_items;
create policy "Users can view order items for accessible orders"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_items.order_id
        and (
          o.customer_id = (select auth.uid())
          or public.is_shop_member(o.shop_id)
          or o.rider_id = (select auth.uid())
          or public.is_platform_admin()
          or (
            public.is_rider()
            and exists (
              select 1 from public.rider_order_offers offer
              where offer.order_id = o.id
                and offer.rider_id = (select auth.uid())
                and offer.state = 'offered' and offer.expires_at > now()
            )
          )
        )
    )
  );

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
      raise exception 'Customers cannot modify protected order or payment fields directly';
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

  raise exception 'Permission denied to update this order';
end;
$$;

-- Anonymous visitor IDs are client-controlled. Restrict public reviews to a
-- signed-in customer who has a completed, paid order with the reviewed shop.
create or replace function public.submit_shop_review(
  p_shop_id uuid,
  p_visitor_id uuid,
  p_rating integer,
  p_review text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Sign in before reviewing a shop'; end if;
  if p_visitor_id is distinct from v_uid then raise exception 'Invalid review account'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5'; end if;
  if char_length(coalesce(p_review, '')) > 1000 then raise exception 'Review must be 1000 characters or fewer'; end if;
  if not exists (select 1 from public.shops where id = p_shop_id and status = 'active' and is_verified) then
    raise exception 'This shop is not available for review';
  end if;
  if not exists (
    select 1 from public.orders o
    where o.shop_id = p_shop_id and o.customer_id = v_uid
      and o.status = 'delivered' and o.payment_status = 'paid' and o.completed_by_customer
  ) then
    raise exception 'Complete and pay for an order from this shop before reviewing it';
  end if;
  insert into public.shop_reviews(shop_id, visitor_id, rating, review)
  values (p_shop_id, v_uid, p_rating, nullif(trim(p_review), ''))
  on conflict (shop_id, visitor_id) do update
    set rating = excluded.rating, review = excluded.review, updated_at = now();
end;
$$;
revoke all on function public.submit_shop_review(uuid, uuid, integer, text) from public, anon;
grant execute on function public.submit_shop_review(uuid, uuid, integer, text) to authenticated;

-- Store browser offer subscriptions only for authenticated owners. The
-- anonymous client-generated visitor ID could otherwise be forged at will.
create or replace function public.save_offer_push_subscription(
  p_visitor_id uuid, p_endpoint text, p_p256dh text, p_auth_key text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then raise exception 'Sign in before enabling offer notifications'; end if;
  if p_visitor_id is distinct from v_uid then raise exception 'Invalid notification account'; end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint) > 2048
     or p_p256dh is null or char_length(p_p256dh) not between 20 and 256
     or p_auth_key is null or char_length(p_auth_key) not between 8 and 128 then
    raise exception 'Invalid browser notification subscription';
  end if;
  insert into public.offer_push_subscriptions(visitor_id, endpoint, p256dh, auth_key, last_seen_at)
  values (v_uid, p_endpoint, p_p256dh, p_auth_key, now())
  on conflict (endpoint) do update
    set visitor_id = excluded.visitor_id, p256dh = excluded.p256dh,
        auth_key = excluded.auth_key, last_seen_at = now()
    where public.offer_push_subscriptions.visitor_id = excluded.visitor_id;
  if not found then raise exception 'This notification endpoint is already registered to another account'; end if;
end;
$$;
revoke all on function public.save_offer_push_subscription(uuid, text, text, text) from public, anon;
grant execute on function public.save_offer_push_subscription(uuid, text, text, text) to authenticated;

-- The public code availability checker is unused and enables account discovery.
revoke all on function public.check_account_availability(text, text) from public, anon, authenticated;

-- Lock proof and order rows so one proof cannot be concurrently or repeatedly
-- accepted and a stale proof cannot change an already-paid order.
create or replace function public.review_order_payment_proof(
  p_proof_id uuid,
  p_approve boolean,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_reviewer_id uuid := (select auth.uid());
  v_order_id uuid;
  v_shop_id uuid;
  v_review_status text;
  v_payment_status public.order_payment_status;
begin
  if v_reviewer_id is null then raise exception 'Authentication is required'; end if;
  select proof.order_id, order_row.shop_id, proof.review_status, order_row.payment_status
    into v_order_id, v_shop_id, v_review_status, v_payment_status
  from public.order_payment_proofs proof
  join public.orders order_row on order_row.id = proof.order_id
  where proof.id = p_proof_id
  for update of proof, order_row;
  if not found then raise exception 'Payment proof not found'; end if;
  if not (public.is_shop_manager(v_shop_id) or public.is_platform_admin()) then
    raise exception 'You do not have permission to review payments for this shop';
  end if;
  if v_review_status <> 'pending' then raise exception 'This payment proof has already been reviewed'; end if;
  if v_payment_status in ('paid', 'refunded') then raise exception 'This order no longer needs payment review'; end if;

  if p_approve then
    update public.order_payment_proofs
    set review_status = 'verified', reviewed_by = v_reviewer_id,
        reviewed_at = now(), rejection_reason = null
    where id = p_proof_id;
    update public.orders
    set payment_status = 'paid',
        status = case when status = 'received' then 'preparing'::public.order_status else status end
    where id = v_order_id;
  else
    update public.order_payment_proofs
    set review_status = 'rejected', reviewed_by = v_reviewer_id,
        reviewed_at = now(), rejection_reason = nullif(trim(p_rejection_reason), '')
    where id = p_proof_id;
    update public.orders set payment_status = 'not_paid' where id = v_order_id;
  end if;
end;
$$;
revoke all on function public.review_order_payment_proof(uuid, boolean, text) from public, anon;
grant execute on function public.review_order_payment_proof(uuid, boolean, text) to authenticated;
