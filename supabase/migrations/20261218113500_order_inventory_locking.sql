create or replace function public.create_marketplace_order(
  p_shop_id uuid,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_delivery_latitude double precision default null,
  p_delivery_longitude double precision default null,
  p_delivery_fee_rwf bigint default 0,
  p_items jsonb default '[]'::jsonb,
  p_notes text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_order_id uuid;
  v_order_number text;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_product_name text;
  v_unit_price bigint;
  v_discount_percent numeric;
  v_effective_price bigint;
  v_item_subtotal bigint;
  v_items_subtotal bigint := 0;
  v_total_price bigint := 0;
  v_stock_quantity integer;
  v_shop_status public.shop_status;
  v_shop_verified boolean;
begin
  if v_customer_id is null then
    raise exception 'Authentication is required to place an order';
  end if;

  if not public.is_current_user_email_verified() then
    raise exception 'Please verify your email before placing an order';
  end if;

  if p_customer_name is null or char_length(trim(p_customer_name)) < 1 then
    raise exception 'Recipient name is required';
  end if;

  if p_customer_phone is null or char_length(trim(p_customer_phone)) < 7 then
    raise exception 'A valid recipient phone number is required';
  end if;

  if p_delivery_address is null or char_length(trim(p_delivery_address)) < 3 then
    raise exception 'A valid delivery address is required';
  end if;

  if jsonb_array_length(p_items) = 0 then
    raise exception 'The cart contains no items';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(p_items) as item(value)
    group by (item.value ->> 'product_id')::uuid
    having count(*) > 1
  ) then
    raise exception 'An item can only appear once per order';
  end if;

  select status, is_verified
  into v_shop_status, v_shop_verified
  from public.shops
  where id = p_shop_id;

  if v_shop_status is null then
    raise exception 'Shop not found';
  end if;

  if v_shop_status <> 'active' or not v_shop_verified then
    raise exception 'This shop is not currently accepting orders';
  end if;

  v_order_number := '#KORA-' || nextval('public.order_number_seq')::text;

  for v_item in
    select item.value
    from jsonb_array_elements(p_items) as item(value)
    order by (item.value ->> 'product_id')::uuid
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    if v_quantity is null or v_quantity <= 0 then
      raise exception 'Item quantity must be greater than zero';
    end if;

    select name, price_rwf, discount_percent, stock_quantity
    into v_product_name, v_unit_price, v_discount_percent, v_stock_quantity
    from public.products
    where id = v_product_id
      and shop_id = p_shop_id
      and status = 'enabled'
    for update;

    if v_product_name is null then
      raise exception 'One or more items in the order are no longer available';
    end if;

    if v_stock_quantity < v_quantity then
      raise exception 'Insufficient stock for product "%"', v_product_name;
    end if;

    if v_discount_percent is not null and v_discount_percent > 0 then
      v_effective_price := round(v_unit_price * (1 - (v_discount_percent / 100.0)));
    else
      v_effective_price := v_unit_price;
    end if;

    v_item_subtotal := v_effective_price * v_quantity;
    v_items_subtotal := v_items_subtotal + v_item_subtotal;
  end loop;

  v_total_price := v_items_subtotal + coalesce(p_delivery_fee_rwf, 0);

  insert into public.orders (
    order_number,
    customer_id,
    shop_id,
    customer_name,
    customer_phone,
    delivery_address,
    delivery_latitude,
    delivery_longitude,
    items_subtotal_rwf,
    delivery_fee_rwf,
    total_price_rwf,
    status,
    payment_status,
    notes
  )
  values (
    v_order_number,
    v_customer_id,
    p_shop_id,
    trim(p_customer_name),
    trim(p_customer_phone),
    trim(p_delivery_address),
    p_delivery_latitude,
    p_delivery_longitude,
    v_items_subtotal,
    coalesce(p_delivery_fee_rwf, 0),
    v_total_price,
    'received',
    'not_paid',
    nullif(trim(p_notes), '')
  )
  returning id into v_order_id;

  for v_item in select * from jsonb_array_elements(p_items)
  loop
    v_product_id := (v_item ->> 'product_id')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;

    select name, price_rwf, discount_percent
    into v_product_name, v_unit_price, v_discount_percent
    from public.products
    where id = v_product_id;

    if v_discount_percent is not null and v_discount_percent > 0 then
      v_effective_price := round(v_unit_price * (1 - (v_discount_percent / 100.0)));
    else
      v_effective_price := v_unit_price;
    end if;

    v_item_subtotal := v_effective_price * v_quantity;

    insert into public.order_items (
      order_id,
      product_id,
      product_name,
      unit_price_rwf,
      quantity,
      subtotal_rwf
    )
    values (
      v_order_id,
      v_product_id,
      v_product_name,
      v_effective_price,
      v_quantity,
      v_item_subtotal
    );

    update public.products
    set stock_quantity = stock_quantity - v_quantity
    where id = v_product_id;
  end loop;

  return v_order_id;
end;
$$;

revoke all on function public.create_marketplace_order(
  uuid, text, text, text, double precision, double precision, bigint, jsonb, text
) from public;

grant execute on function public.create_marketplace_order(
  uuid, text, text, text, double precision, double precision, bigint, jsonb, text
) to authenticated;
