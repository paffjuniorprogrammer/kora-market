create type public.order_status as enum (
  'received',
  'accepted',
  'preparing',
  'rider_assigned',
  'picked_up',
  'delivered',
  'cancelled'
);

create type public.order_payment_status as enum (
  'not_paid',
  'pending_verification',
  'paid',
  'refunded'
);

create sequence if not exists public.order_number_seq start with 1051;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique check (order_number ~ '^#KORA-[0-9]+$'),
  customer_id uuid not null references auth.users(id) on delete restrict,
  shop_id uuid not null references public.shops(id) on delete restrict,
  rider_id uuid references auth.users(id) on delete set null,
  customer_name text not null check (char_length(trim(customer_name)) between 1 and 120),
  customer_phone text not null check (char_length(trim(customer_phone)) >= 7),
  delivery_address text not null check (char_length(trim(delivery_address)) between 3 and 300),
  delivery_latitude double precision check (delivery_latitude between -90 and 90),
  delivery_longitude double precision check (delivery_longitude between -180 and 180),
  items_subtotal_rwf bigint not null check (items_subtotal_rwf >= 0),
  delivery_fee_rwf bigint not null default 0 check (delivery_fee_rwf >= 0),
  total_price_rwf bigint not null check (total_price_rwf >= 0),
  status public.order_status not null default 'received',
  payment_status public.order_payment_status not null default 'not_paid',
  payment_method text not null default 'momo',
  payment_reference text,
  payment_proof_path text,
  notes text,
  rider_rating integer check (rider_rating between 1 and 5),
  rider_review text,
  completed_by_customer boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null check (char_length(trim(product_name)) >= 1),
  unit_price_rwf bigint not null check (unit_price_rwf >= 0),
  quantity integer not null check (quantity > 0),
  subtotal_rwf bigint not null check (subtotal_rwf >= 0),
  created_at timestamptz not null default now()
);

create index orders_customer_id_idx
  on public.orders (customer_id, created_at desc);

create index orders_shop_id_idx
  on public.orders (shop_id, status, created_at desc);

create index orders_rider_id_idx
  on public.orders (rider_id, status)
  where rider_id is not null;

create index orders_status_idx
  on public.orders (status, created_at desc);

create index order_items_order_id_idx
  on public.order_items (order_id);

create index order_items_product_id_idx
  on public.order_items (product_id);

create trigger set_orders_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- Helper function to check if current user is an active rider
create or replace function public.is_rider()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = 'rider'::public.app_role
  );
$$;

alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Orders RLS Policies
-- 1. SELECT
create policy "Customers can view their own orders"
  on public.orders for select
  to authenticated
  using (customer_id = (select auth.uid()));

create policy "Shop members can view orders for their shop"
  on public.orders for select
  to authenticated
  using (public.is_shop_member(shop_id));

create policy "Riders can view assigned orders or available dispatches"
  on public.orders for select
  to authenticated
  using (
    rider_id = (select auth.uid())
    or (
      public.is_rider()
      and rider_id is null
      and status in ('accepted', 'preparing')
    )
  );

create policy "Platform admins can view all orders"
  on public.orders for select
  to authenticated
  using (public.is_platform_admin());

-- 2. INSERT
create policy "Authenticated customers can insert orders"
  on public.orders for insert
  to authenticated
  with check (
    customer_id = (select auth.uid())
    and public.is_current_user_email_verified()
  );

-- 3. UPDATE
create policy "Customers can update their own orders"
  on public.orders for update
  to authenticated
  using (customer_id = (select auth.uid()))
  with check (customer_id = (select auth.uid()));

create policy "Shop managers can update orders for their shop"
  on public.orders for update
  to authenticated
  using (public.is_shop_manager(shop_id))
  with check (public.is_shop_manager(shop_id));

create policy "Assigned riders can update order delivery status"
  on public.orders for update
  to authenticated
  using (
    rider_id = (select auth.uid())
    or (
      public.is_rider()
      and rider_id is null
      and status in ('accepted', 'preparing')
    )
  )
  with check (
    rider_id = (select auth.uid())
    or (
      public.is_rider()
      and rider_id is null
      and status in ('accepted', 'preparing')
    )
  );

create policy "Platform admins can update any order"
  on public.orders for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- Order Items RLS Policies
create policy "Users can view order items for accessible orders"
  on public.order_items for select
  to authenticated
  using (
    exists (
      select 1
      from public.orders as o
      where o.id = order_items.order_id
        and (
          o.customer_id = (select auth.uid())
          or public.is_shop_member(o.shop_id)
          or o.rider_id = (select auth.uid())
          or public.is_platform_admin()
          or (
            public.is_rider()
            and o.rider_id is null
            and o.status in ('accepted', 'preparing')
          )
        )
    )
  );

create policy "Customers can insert items for their own orders"
  on public.order_items for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.orders as o
      where o.id = order_items.order_id
        and o.customer_id = (select auth.uid())
    )
  );

-- Payment Proofs Storage Bucket
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'order-payment-proofs',
  'order-payment-proofs',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view order payment proofs"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'order-payment-proofs');

create policy "Authenticated customers can upload payment proofs"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'order-payment-proofs'
    and split_part(name, '/', 1) = (select auth.uid())::text
  );

-- Atomic RPC function to create a complete marketplace order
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

  -- Validate shop exists, is active and verified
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

  -- Generate order number
  v_order_number := '#KORA-' || nextval('public.order_number_seq')::text;

  -- First pass: validate items, calculate subtotal and stock
  for v_item in select * from jsonb_array_elements(p_items)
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
      and status = 'enabled';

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

  -- Insert Order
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

  -- Second pass: insert order items and decrement stock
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
