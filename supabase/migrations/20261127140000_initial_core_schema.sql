create type public.app_role as enum (
  'client',
  'seller',
  'rider',
  'admin'
);

create type public.shop_status as enum (
  'pending',
  'active',
  'suspended',
  'rejected'
);

create type public.shop_member_role as enum (
  'owner',
  'manager',
  'staff'
);

create type public.product_status as enum (
  'enabled',
  'disabled'
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  avatar_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  tagline text,
  description text,
  category text not null,
  phone text,
  email text,
  image_path text,
  banner_path text,
  province text,
  district text,
  sector text,
  cell text,
  street text,
  landmark text,
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  status public.shop_status not null default 'pending',
  is_verified boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.shop_memberships (
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role public.shop_member_role not null default 'staff',
  created_at timestamptz not null default now(),
  primary key (shop_id, user_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  category text not null,
  description text,
  unit text not null default '1 unit',
  price_rwf bigint not null check (price_rwf >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  image_path text,
  status public.product_status not null default 'enabled',
  discount_percent numeric(5, 2) check (discount_percent between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, shop_id)
);

create table public.product_costs (
  product_id uuid primary key,
  shop_id uuid not null,
  purchase_price_rwf bigint not null check (purchase_price_rwf >= 0),
  updated_at timestamptz not null default now(),
  foreign key (product_id, shop_id)
    references public.products(id, shop_id)
    on delete cascade
);

create index shops_status_category_idx
  on public.shops (status, category);

create index shops_district_idx
  on public.shops (district);

create index shop_memberships_user_id_idx
  on public.shop_memberships (user_id);

create index products_shop_status_idx
  on public.products (shop_id, status);

create index products_category_idx
  on public.products (category);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.is_platform_admin()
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
      and role = 'admin'::public.app_role
  );
$$;

create or replace function public.is_shop_member(target_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.shop_memberships
    where shop_id = target_shop_id
      and user_id = (select auth.uid())
  );
$$;

create or replace function public.is_shop_manager(target_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.shop_memberships
    where shop_id = target_shop_id
      and user_id = (select auth.uid())
      and role in ('owner'::public.shop_member_role, 'manager'::public.shop_member_role)
  );
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(new.phone, '')
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

create or replace function public.create_shop_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.shop_memberships (shop_id, user_id, role)
  values (new.id, new.created_by, 'owner')
  on conflict (shop_id, user_id) do nothing;

  return new;
end;
$$;

create or replace function public.protect_shop_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.created_by,
    new.status,
    new.is_verified
  ) is distinct from (
    old.created_by,
    old.status,
    old.is_verified
  )
  and not public.is_platform_admin()
  and coalesce(auth.role(), '') <> 'service_role'
  and current_user not in ('postgres', 'supabase_admin')
  then
    raise exception 'Only platform admins can change shop ownership or review status';
  end if;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_auth_user();

create trigger set_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_shops_updated_at
  before update on public.shops
  for each row execute function public.set_updated_at();

create trigger create_shop_owner_membership_after_insert
  after insert on public.shops
  for each row execute function public.create_shop_owner_membership();

create trigger protect_shop_review_fields_before_update
  before update on public.shops
  for each row execute function public.protect_shop_review_fields();

create trigger set_products_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

create trigger set_product_costs_updated_at
  before update on public.product_costs
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.shops enable row level security;
alter table public.shop_memberships enable row level security;
alter table public.products enable row level security;
alter table public.product_costs enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select
  to authenticated
  using (id = (select auth.uid()));

create policy "Users can update their own profile"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "Users and admins can read role assignments"
  on public.user_roles for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());

create policy "Anyone can view active verified shops"
  on public.shops for select
  to anon, authenticated
  using (status = 'active' and is_verified);

create policy "Shop members and admins can view managed shops"
  on public.shops for select
  to authenticated
  using (public.is_shop_member(id) or public.is_platform_admin());

create policy "Authenticated users can submit pending shops"
  on public.shops for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and status = 'pending'
    and not is_verified
  );

create policy "Shop managers can update shop details"
  on public.shops for update
  to authenticated
  using (public.is_shop_manager(id))
  with check (public.is_shop_manager(id));

create policy "Admins can update any shop"
  on public.shops for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "Admins can delete shops"
  on public.shops for delete
  to authenticated
  using (public.is_platform_admin());

create policy "Users can view their memberships"
  on public.shop_memberships for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_shop_member(shop_id)
    or public.is_platform_admin()
  );

create policy "Anyone can view enabled products in active verified shops"
  on public.products for select
  to anon, authenticated
  using (
    status = 'enabled'
    and exists (
      select 1
      from public.shops
      where shops.id = products.shop_id
        and shops.status = 'active'
        and shops.is_verified
    )
  );

create policy "Shop members and admins can view all shop products"
  on public.products for select
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members can add products"
  on public.products for insert
  to authenticated
  with check (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members can update products"
  on public.products for update
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin())
  with check (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members can delete products"
  on public.products for delete
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members and admins can view product costs"
  on public.product_costs for select
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members and admins can add product costs"
  on public.product_costs for insert
  to authenticated
  with check (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members and admins can update product costs"
  on public.product_costs for update
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin())
  with check (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Shop members and admins can delete product costs"
  on public.product_costs for delete
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin());

revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;

grant select on public.shops, public.products to anon;
grant select, insert, update, delete
  on public.profiles, public.shops, public.shop_memberships,
     public.products, public.product_costs
  to authenticated;
grant select on public.shop_memberships to authenticated;

revoke all on function public.is_platform_admin() from public;
revoke all on function public.is_shop_member(uuid) from public;
revoke all on function public.is_shop_manager(uuid) from public;
revoke all on function public.set_updated_at() from public, anon, authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.create_shop_owner_membership() from public, anon, authenticated;
revoke all on function public.protect_shop_review_fields() from public, anon, authenticated;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.is_shop_member(uuid) to authenticated;
grant execute on function public.is_shop_manager(uuid) to authenticated;

insert into public.profiles (id, full_name, phone)
select
  id,
  nullif(raw_user_meta_data ->> 'full_name', ''),
  nullif(phone, '')
from auth.users
on conflict (id) do nothing;
