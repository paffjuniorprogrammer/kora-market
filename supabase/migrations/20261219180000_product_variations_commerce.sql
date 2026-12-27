-- Product media and concrete sellable variation combinations.
create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  shop_id uuid not null references public.shops(id) on delete cascade,
  image_path text not null check (char_length(image_path) between 1 and 2048),
  sort_order integer not null default 0 check (sort_order >= 0),
  created_at timestamptz not null default now(),
  foreign key (product_id, shop_id) references public.products(id, shop_id) on delete cascade,
  unique (product_id, sort_order)
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null,
  shop_id uuid not null,
  sku text check (sku is null or char_length(trim(sku)) between 1 and 100),
  attributes jsonb not null check (jsonb_typeof(attributes) = 'object' and attributes <> '{}'::jsonb),
  price_rwf bigint not null check (price_rwf >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_available boolean not null default true,
  image_path text check (image_path is null or char_length(image_path) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (product_id, shop_id) references public.products(id, shop_id) on delete cascade,
  unique (id, product_id),
  unique (product_id, attributes)
);

create unique index if not exists product_variants_shop_sku_unique
  on public.product_variants(shop_id, lower(sku)) where sku is not null;
create index if not exists product_variants_product_idx on public.product_variants(product_id, is_available, stock_quantity);
create index if not exists product_images_product_sort_idx on public.product_images(product_id, sort_order);

drop trigger if exists set_product_variants_updated_at on public.product_variants;
create trigger set_product_variants_updated_at before update on public.product_variants
  for each row execute function public.set_updated_at();

alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
grant select on public.product_images, public.product_variants to anon, authenticated;

-- Production may already have these policies from an earlier manual schema
-- apply. Recreate them here so this migration remains safe to replay.
drop policy if exists "Public can view media for published products" on public.product_images;
drop policy if exists "Managers can view all shop product media" on public.product_images;
drop policy if exists "Public can view variants for published products" on public.product_variants;
drop policy if exists "Managers can view all shop variants" on public.product_variants;

create policy "Public can view media for published products" on public.product_images
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_images.product_id and p.status = 'enabled')
  );
create policy "Managers can view all shop product media" on public.product_images
  for select to authenticated using (public.is_shop_member(shop_id) or public.is_platform_admin());
create policy "Public can view variants for published products" on public.product_variants
  for select to anon, authenticated using (
    exists (select 1 from public.products p where p.id = product_variants.product_id and p.status = 'enabled')
  );
create policy "Managers can view all shop variants" on public.product_variants
  for select to authenticated using (public.is_shop_member(shop_id) or public.is_platform_admin());

create or replace function public.set_shop_product_variants(p_product_id uuid, p_shop_id uuid, p_variants jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_item jsonb; v_id uuid; v_sku text; v_attrs jsonb; v_price bigint; v_stock integer; v_available boolean; v_image text;
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;
  if not exists (select 1 from public.products p where p.id = p_product_id and p.shop_id = p_shop_id) then
    raise exception 'Product was not found in this shop';
  end if;
  if p_variants is null or jsonb_typeof(p_variants) <> 'array' or jsonb_array_length(p_variants) > 500 then
    raise exception 'Product variations must be an array with no more than 500 combinations';
  end if;
  for v_item in select value from jsonb_array_elements(p_variants)
  loop
    v_id := nullif(v_item ->> 'id', '')::uuid;
    v_sku := nullif(trim(v_item ->> 'sku'), '');
    v_attrs := v_item -> 'attributes';
    v_price := (v_item ->> 'price_rwf')::bigint;
    v_stock := (v_item ->> 'stock_quantity')::integer;
    v_available := coalesce((v_item ->> 'is_available')::boolean, true);
    v_image := nullif(trim(v_item ->> 'image_path'), '');
    if coalesce(jsonb_typeof(v_attrs), '') <> 'object' or v_attrs = '{}'::jsonb then raise exception 'Each variation needs at least one attribute'; end if;
    if v_image is not null and v_image !~ '^https?://' and v_image not like p_shop_id::text || '/%' then
      raise exception 'Variation images must belong to this shop';
    end if;
    if v_price is null or v_price < 0 or v_stock is null or v_stock < 0 then raise exception 'Variation price and stock must be zero or greater'; end if;
    if v_id is not null then
      update public.product_variants set sku = v_sku, attributes = v_attrs, price_rwf = v_price,
        stock_quantity = v_stock, is_available = v_available, image_path = v_image
      where id = v_id and product_id = p_product_id and shop_id = p_shop_id;
      if not found then raise exception 'Variation does not belong to this product'; end if;
    else
      insert into public.product_variants(product_id, shop_id, sku, attributes, price_rwf, stock_quantity, is_available, image_path)
      values (p_product_id, p_shop_id, v_sku, v_attrs, v_price, v_stock, v_available, v_image);
    end if;
  end loop;
  delete from public.product_variants v where v.product_id = p_product_id and v.shop_id = p_shop_id
    and not exists (
      select 1 from jsonb_array_elements(p_variants) x
      where nullif(x.value ->> 'id', '')::uuid = v.id
    );
end;
$$;

create or replace function public.set_shop_product_images(p_product_id uuid, p_shop_id uuid, p_images jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_image jsonb;
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;
  if not exists (select 1 from public.products p where p.id = p_product_id and p.shop_id = p_shop_id) then
    raise exception 'Product was not found in this shop';
  end if;
  if p_images is null or jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) > 20 then
    raise exception 'Product gallery must contain no more than 20 images';
  end if;
  delete from public.product_images where product_id = p_product_id and shop_id = p_shop_id;
  for v_image in select value from jsonb_array_elements(p_images)
  loop
    if nullif(trim(v_image ->> 'image_path'), '') is null then raise exception 'Gallery image path is required'; end if;
    if trim(v_image ->> 'image_path') !~ '^https?://' and trim(v_image ->> 'image_path') not like p_shop_id::text || '/%' then
      raise exception 'Gallery images must belong to this shop';
    end if;
    insert into public.product_images(product_id, shop_id, image_path, sort_order)
    values (p_product_id, p_shop_id, trim(v_image ->> 'image_path'), (v_image ->> 'sort_order')::integer);
  end loop;
end;
$$;

revoke all on function public.set_shop_product_variants(uuid, uuid, jsonb) from public;
revoke all on function public.set_shop_product_images(uuid, uuid, jsonb) from public;
grant execute on function public.set_shop_product_variants(uuid, uuid, jsonb) to authenticated;
grant execute on function public.set_shop_product_images(uuid, uuid, jsonb) to authenticated;

alter table public.order_items add column if not exists product_variant_id uuid;
alter table public.order_items add column if not exists variant_attributes jsonb not null default '{}'::jsonb;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'order_items_variant_product_fk') then
    alter table public.order_items add constraint order_items_variant_product_fk
      foreign key (product_variant_id, product_id) references public.product_variants(id, product_id) on delete set null (product_variant_id);
  end if;
end $$;

-- Variant stock and price are read and locked inside the same checkout transaction.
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
begin
  if v_customer_id is null or not public.is_current_user_email_verified() then raise exception 'Authentication is required to place an order'; end if;
  if p_customer_name is null or char_length(trim(p_customer_name)) < 1 then raise exception 'Recipient name is required'; end if;
  if p_customer_phone is null or char_length(trim(p_customer_phone)) < 7 then raise exception 'A valid recipient phone number is required'; end if;
  if p_delivery_address is null or char_length(trim(p_delivery_address)) < 3 then raise exception 'A valid delivery address is required'; end if;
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
    elsif v_has_variants then
      raise exception 'Choose an available variation for %', v_product_name;
    end if;
    if v_stock < v_quantity then raise exception 'Insufficient stock for product "%"', v_product_name; end if;
    v_effective_price := case when v_discount is not null and v_discount > 0 then round(v_unit_price * (1 - v_discount / 100.0)) else v_unit_price end;
    v_items_subtotal := v_items_subtotal + v_effective_price * v_quantity;
  end loop;

  v_total := v_items_subtotal + coalesce(p_delivery_fee_rwf, 0);
  v_order_number := '#KORA-' || nextval('public.order_number_seq')::text;
  insert into public.orders(order_number, customer_id, shop_id, customer_name, customer_phone, delivery_address,
    delivery_latitude, delivery_longitude, items_subtotal_rwf, delivery_fee_rwf, total_price_rwf, status, payment_status, notes)
  values (v_order_number, v_customer_id, p_shop_id, trim(p_customer_name), trim(p_customer_phone), trim(p_delivery_address),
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
