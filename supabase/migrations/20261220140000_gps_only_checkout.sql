-- A GPS pin is enough to place an order. Keep the text address optional when
-- coordinates are present, while preserving a non-empty legacy display value.
create or replace function public.create_marketplace_order(
  p_shop_id uuid, p_customer_name text, p_customer_phone text, p_delivery_address text,
  p_delivery_latitude double precision default null, p_delivery_longitude double precision default null,
  p_delivery_fee_rwf bigint default 0, p_items jsonb default '[]'::jsonb, p_notes text default null
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_customer_id uuid := (select auth.uid()); v_order_id uuid; v_order_number text; v_item jsonb;
  v_product_id uuid; v_variant_id uuid; v_quantity integer; v_product_name text; v_unit_price bigint;
  v_discount numeric; v_effective_price bigint; v_stock integer; v_attrs jsonb; v_has_variants boolean;
  v_subtotal bigint; v_items_subtotal bigint := 0; v_total bigint := 0; v_shop_status public.shop_status; v_shop_verified boolean;
  v_delivery_address text := nullif(trim(coalesce(p_delivery_address, '')), '');
begin
  if v_customer_id is null or not public.is_current_user_email_verified() then raise exception 'Authentication is required to place an order'; end if;
  if p_customer_name is null or char_length(trim(p_customer_name)) < 1 then raise exception 'Recipient name is required'; end if;
  if p_customer_phone is null or char_length(trim(p_customer_phone)) < 7 then raise exception 'A valid recipient phone number is required'; end if;
  if (p_delivery_latitude is null) <> (p_delivery_longitude is null) then raise exception 'Provide both delivery GPS coordinates or leave both empty'; end if;
  if p_delivery_latitude is not null and (p_delivery_latitude not between -90 and 90 or p_delivery_longitude not between -180 and 180) then raise exception 'Delivery GPS coordinates are invalid'; end if;
  if (v_delivery_address is null or char_length(v_delivery_address) < 3) and p_delivery_latitude is null then
    raise exception 'Enter a delivery address or allow location access';
  end if;
  if v_delivery_address is null then v_delivery_address := 'GPS location provided'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then raise exception 'The cart contains no items'; end if;
  if coalesce(p_delivery_fee_rwf, 0) < 0 then raise exception 'Delivery fee cannot be negative'; end if;
  if exists (select 1 from jsonb_array_elements(p_items) x group by (x.value ->> 'product_id')::uuid, nullif(x.value ->> 'variant_id','') having count(*) > 1) then raise exception 'A variation can only appear once per order'; end if;
  select status, is_verified into v_shop_status, v_shop_verified from public.shops where id = p_shop_id;
  if v_shop_status is distinct from 'active' or not coalesce(v_shop_verified, false) then raise exception 'This shop is not currently accepting orders'; end if;

  for v_item in select value from jsonb_array_elements(p_items) order by (value ->> 'product_id')::uuid, coalesce(value ->> 'variant_id','') loop
    v_product_id := (v_item ->> 'product_id')::uuid; v_variant_id := nullif(v_item ->> 'variant_id','')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    if v_quantity is null or v_quantity <= 0 then raise exception 'Item quantity must be greater than zero'; end if;
    select name, price_rwf, discount_percent, stock_quantity into v_product_name, v_unit_price, v_discount, v_stock
      from public.products where id = v_product_id and shop_id = p_shop_id and status = 'enabled' for update;
    if v_product_name is null then raise exception 'One or more items are no longer available'; end if;
    select exists(select 1 from public.product_variants where product_id = v_product_id) into v_has_variants;
    v_attrs := '{}'::jsonb;
    if v_variant_id is not null then
      select price_rwf, stock_quantity, attributes into v_unit_price, v_stock, v_attrs from public.product_variants
      where id = v_variant_id and product_id = v_product_id and shop_id = p_shop_id and is_available for update;
      if not found then raise exception 'A selected product variation is no longer available'; end if;
    elsif v_has_variants then raise exception 'Choose an available variation for %', v_product_name;
    end if;
    if v_stock < v_quantity then raise exception 'Insufficient stock for product "%"', v_product_name; end if;
    v_effective_price := case when v_discount is not null and v_discount > 0 then round(v_unit_price * (1 - v_discount / 100.0)) else v_unit_price end;
    v_items_subtotal := v_items_subtotal + v_effective_price * v_quantity;
  end loop;

  v_total := v_items_subtotal + coalesce(p_delivery_fee_rwf, 0);
  v_order_number := '#KORA-' || nextval('public.order_number_seq')::text;
  insert into public.orders(order_number, customer_id, shop_id, customer_name, customer_phone, delivery_address,
    delivery_latitude, delivery_longitude, items_subtotal_rwf, delivery_fee_rwf, total_price_rwf, status, payment_status, notes)
  values (v_order_number, v_customer_id, p_shop_id, trim(p_customer_name), trim(p_customer_phone), v_delivery_address,
    p_delivery_latitude, p_delivery_longitude, v_items_subtotal, coalesce(p_delivery_fee_rwf,0), v_total, 'received', 'not_paid', nullif(trim(p_notes),''))
  returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_product_id := (v_item ->> 'product_id')::uuid; v_variant_id := nullif(v_item ->> 'variant_id','');
    v_quantity := (v_item ->> 'quantity')::integer;
    select name, price_rwf, discount_percent into v_product_name, v_unit_price, v_discount from public.products where id = v_product_id;
    v_attrs := '{}'::jsonb;
    if v_variant_id is not null then
      select price_rwf, attributes into v_unit_price, v_attrs from public.product_variants where id = v_variant_id::uuid and product_id = v_product_id;
    end if;
    v_effective_price := case when v_discount is not null and v_discount > 0 then round(v_unit_price * (1 - v_discount / 100.0)) else v_unit_price end;
    v_subtotal := v_effective_price * v_quantity;
    insert into public.order_items(order_id, product_id, product_variant_id, variant_attributes, product_name, unit_price_rwf, quantity, subtotal_rwf)
      values(v_order_id, v_product_id, v_variant_id::uuid, v_attrs, v_product_name, v_effective_price, v_quantity, v_subtotal);
    if v_variant_id is not null then
      update public.product_variants set stock_quantity = stock_quantity - v_quantity where id = v_variant_id::uuid;
      update public.products set stock_quantity = greatest(0, stock_quantity - v_quantity) where id = v_product_id;
    else
      update public.products set stock_quantity = stock_quantity - v_quantity where id = v_product_id;
    end if;
  end loop;
  return v_order_id;
end;
$$;

revoke all on function public.create_marketplace_order(uuid,text,text,text,double precision,double precision,bigint,jsonb,text) from public;
grant execute on function public.create_marketplace_order(uuid,text,text,text,double precision,double precision,bigint,jsonb,text) to authenticated;
