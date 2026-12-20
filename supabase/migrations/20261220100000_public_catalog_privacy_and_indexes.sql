-- Keep public catalog reads limited to published shop data and aggregated ratings.
-- Public signup must not expose whether an email or phone number belongs to an account.
revoke all on function public.check_account_availability(text, text) from public, anon, authenticated;

drop policy if exists "Anyone can read shop reviews" on public.shop_reviews;
revoke all on public.shop_reviews from anon, authenticated;

create or replace function public.get_public_shop_review_summary()
returns table(shop_id uuid, average_rating numeric, review_count bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select r.shop_id, round(avg(r.rating)::numeric, 2), count(*)
  from public.shop_reviews r
  join public.shops s on s.id = r.shop_id
  where s.status = 'active' and s.is_verified
  group by r.shop_id;
$$;
revoke all on function public.get_public_shop_review_summary() from public;
grant execute on function public.get_public_shop_review_summary() to anon, authenticated;

-- Customers need the merchant code to pay for orders, but never need direct table access.
create or replace function public.get_public_shop_payment_details()
returns table(shop_id uuid, merchant_code text, account_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.shop_id, p.merchant_code, p.account_name
  from public.shop_payout_accounts p
  join public.shops s on s.id = p.shop_id
  where s.status = 'active' and s.is_verified;
$$;
revoke all on function public.get_public_shop_payment_details() from public;
grant execute on function public.get_public_shop_payment_details() to anon, authenticated;

-- Save a product and all its options/media rows in one database transaction.
create or replace function public.save_shop_product(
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
  p_discount_percent numeric,
  p_available_sizes text[],
  p_available_colors text[],
  p_variants jsonb,
  p_images jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare v_product_id uuid;
begin
  if not (public.is_active_shop_manager(p_shop_id) or public.is_platform_admin()) then
    raise exception 'You are not allowed to manage products for this shop';
  end if;

  if p_product_id is null then
    v_product_id := public.create_shop_product(
      p_shop_id, p_name, p_category, p_description, p_unit, p_price_rwf,
      p_purchase_price_rwf, p_stock_quantity, p_image_path, p_discount_percent
    );
  else
    perform public.update_shop_product(
      p_product_id, p_shop_id, p_name, p_category, p_description, p_unit,
      p_price_rwf, p_purchase_price_rwf, p_stock_quantity, p_image_path, p_discount_percent
    );
    v_product_id := p_product_id;
  end if;

  perform public.set_shop_product_options(v_product_id, p_shop_id, p_available_sizes, p_available_colors);
  perform public.set_shop_product_variants(v_product_id, p_shop_id, coalesce(p_variants, '[]'::jsonb));
  perform public.set_shop_product_images(v_product_id, p_shop_id, coalesce(p_images, '[]'::jsonb));
  return v_product_id;
end;
$$;
revoke all on function public.save_shop_product(uuid,uuid,text,text,text,text,bigint,bigint,integer,text,numeric,text[],text[],jsonb,jsonb) from public;
grant execute on function public.save_shop_product(uuid,uuid,text,text,text,text,bigint,bigint,integer,text,numeric,text[],text[],jsonb,jsonb) to authenticated;

-- Media and variation details are public only when their shop is public too.
drop policy if exists "Public can view media for published products" on public.product_images;
create policy "Public can view media for published products" on public.product_images
  for select to anon, authenticated using (
    exists (
      select 1 from public.products p
      join public.shops s on s.id = p.shop_id
      where p.id = product_images.product_id and p.status = 'enabled'
        and s.status = 'active' and s.is_verified
    )
  );

drop policy if exists "Public can view variants for published products" on public.product_variants;
create policy "Public can view variants for published products" on public.product_variants
  for select to anon, authenticated using (
    exists (
      select 1 from public.products p
      join public.shops s on s.id = p.shop_id
      where p.id = product_variants.product_id and p.status = 'enabled'
        and s.status = 'active' and s.is_verified
    )
  );

-- Support the common public-catalog and per-account order access paths.
create index if not exists shops_public_created_at_idx
  on public.shops (created_at desc) where status = 'active' and is_verified;
create index if not exists products_public_created_at_idx
  on public.products (created_at desc) where status = 'enabled';
create index if not exists orders_customer_created_at_idx
  on public.orders (customer_id, created_at desc);
create index if not exists orders_shop_created_at_idx
  on public.orders (shop_id, created_at desc);
