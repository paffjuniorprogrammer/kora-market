insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'product-media',
  'product-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view product media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-media');

create policy "Active shop managers can upload product media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-media'
    and case
      when split_part(name, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      then public.is_active_shop_manager(split_part(name, '/', 1)::uuid)
      else false
    end
  );

create policy "Active shop managers can delete product media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-media'
    and case
      when split_part(name, '/', 1) ~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
      then public.is_active_shop_manager(split_part(name, '/', 1)::uuid)
      else false
    end
  );

create or replace function public.create_shop_product(
  p_shop_id uuid,
  p_name text,
  p_category text,
  p_description text,
  p_unit text,
  p_price_rwf bigint,
  p_purchase_price_rwf bigint,
  p_stock_quantity integer,
  p_image_path text,
  p_discount_percent numeric default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_product_id uuid;
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;

  if p_name is null or char_length(trim(p_name)) not between 1 and 200 then
    raise exception 'Product name must be between 1 and 200 characters';
  end if;
  if p_category is null or char_length(trim(p_category)) = 0 then
    raise exception 'Product category is required';
  end if;
  if p_unit is null or char_length(trim(p_unit)) = 0 then
    raise exception 'Product unit is required';
  end if;
  if p_price_rwf is null or p_price_rwf < 0
     or p_purchase_price_rwf is null or p_purchase_price_rwf < 0 then
    raise exception 'Product prices must be zero or greater';
  end if;
  if p_stock_quantity is null or p_stock_quantity < 0 then
    raise exception 'Stock quantity must be zero or greater';
  end if;
  if p_discount_percent is not null and p_discount_percent not between 0 and 100 then
    raise exception 'Discount must be between 0 and 100 percent';
  end if;
  if p_image_path is not null and char_length(p_image_path) > 2048 then
    raise exception 'Product image path is too long';
  end if;

  insert into public.products (
    shop_id,
    name,
    category,
    description,
    unit,
    price_rwf,
    stock_quantity,
    image_path,
    status,
    discount_percent
  )
  values (
    p_shop_id,
    trim(p_name),
    trim(p_category),
    nullif(trim(p_description), ''),
    trim(p_unit),
    p_price_rwf,
    p_stock_quantity,
    nullif(trim(p_image_path), ''),
    'enabled',
    p_discount_percent
  )
  returning id into new_product_id;

  insert into public.product_costs (product_id, shop_id, purchase_price_rwf)
  values (new_product_id, p_shop_id, p_purchase_price_rwf);

  return new_product_id;
end;
$$;

create or replace function public.update_shop_product(
  p_product_id uuid,
  p_shop_id uuid,
  p_name text,
  p_category text,
  p_description text,
  p_unit text,
  p_price_rwf bigint,
  p_purchase_price_rwf bigint,
  p_stock_quantity integer,
  p_image_path text,
  p_discount_percent numeric default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;

  if p_name is null or char_length(trim(p_name)) not between 1 and 200 then
    raise exception 'Product name must be between 1 and 200 characters';
  end if;
  if p_category is null or char_length(trim(p_category)) = 0 then
    raise exception 'Product category is required';
  end if;
  if p_unit is null or char_length(trim(p_unit)) = 0 then
    raise exception 'Product unit is required';
  end if;
  if p_price_rwf is null or p_price_rwf < 0
     or p_purchase_price_rwf is null or p_purchase_price_rwf < 0 then
    raise exception 'Product prices must be zero or greater';
  end if;
  if p_stock_quantity is null or p_stock_quantity < 0 then
    raise exception 'Stock quantity must be zero or greater';
  end if;
  if p_discount_percent is not null and p_discount_percent not between 0 and 100 then
    raise exception 'Discount must be between 0 and 100 percent';
  end if;
  if p_image_path is not null and char_length(p_image_path) > 2048 then
    raise exception 'Product image path is too long';
  end if;

  update public.products
  set name = trim(p_name),
      category = trim(p_category),
      description = nullif(trim(p_description), ''),
      unit = trim(p_unit),
      price_rwf = p_price_rwf,
      stock_quantity = p_stock_quantity,
      image_path = nullif(trim(p_image_path), ''),
      discount_percent = p_discount_percent
  where id = p_product_id
    and shop_id = p_shop_id;

  if not found then
    raise exception 'Product was not found in this shop';
  end if;

  insert into public.product_costs (product_id, shop_id, purchase_price_rwf)
  values (p_product_id, p_shop_id, p_purchase_price_rwf)
  on conflict (product_id) do update
  set shop_id = excluded.shop_id,
      purchase_price_rwf = excluded.purchase_price_rwf;
end;
$$;

create or replace function public.set_shop_product_status(
  p_product_id uuid,
  p_shop_id uuid,
  p_enabled boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;

  update public.products
  set status = case when p_enabled then 'enabled'::public.product_status else 'disabled'::public.product_status end
  where id = p_product_id
    and shop_id = p_shop_id;

  if not found then
    raise exception 'Product was not found in this shop';
  end if;
end;
$$;

create or replace function public.delete_shop_product(
  p_product_id uuid,
  p_shop_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;

  delete from public.products
  where id = p_product_id
    and shop_id = p_shop_id;

  if not found then
    raise exception 'Product was not found in this shop';
  end if;
end;
$$;

drop policy "Shop members and admins can view product costs"
  on public.product_costs;

create policy "Shop managers and admins can view product costs"
  on public.product_costs for select
  to authenticated
  using (public.is_active_shop_manager(shop_id) or public.is_platform_admin());

revoke insert, update, delete on public.products from authenticated;
revoke insert, update, delete on public.product_costs from authenticated;

revoke all on function public.create_shop_product(
  uuid, text, text, text, text, bigint, bigint, integer, text, numeric
) from public;
revoke all on function public.update_shop_product(
  uuid, uuid, text, text, text, text, bigint, bigint, integer, text, numeric
) from public;
revoke all on function public.set_shop_product_status(uuid, uuid, boolean) from public;
revoke all on function public.delete_shop_product(uuid, uuid) from public;

grant execute on function public.create_shop_product(
  uuid, text, text, text, text, bigint, bigint, integer, text, numeric
) to authenticated;
grant execute on function public.update_shop_product(
  uuid, uuid, text, text, text, text, bigint, bigint, integer, text, numeric
) to authenticated;
grant execute on function public.set_shop_product_status(uuid, uuid, boolean) to authenticated;
grant execute on function public.delete_shop_product(uuid, uuid) to authenticated;
