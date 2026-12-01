alter table public.profiles
  add column terms_accepted_at timestamptz;

alter table public.shops
  add column rejection_reason text,
  add column reviewed_at timestamptz,
  add column reviewed_by uuid references auth.users(id) on delete set null;

create type public.shop_document_type as enum (
  'rdb',
  'tin',
  'store_photo',
  'momo_proof',
  'license'
);

create type public.shop_document_review_status as enum (
  'pending',
  'verified',
  'rejected'
);

create table public.shop_documents (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  document_type public.shop_document_type not null,
  storage_path text not null unique,
  review_status public.shop_document_review_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  unique (shop_id, document_type)
);

create table public.shop_payout_accounts (
  shop_id uuid primary key references public.shops(id) on delete cascade,
  merchant_code text not null check (char_length(trim(merchant_code)) between 3 and 80),
  account_name text not null check (char_length(trim(account_name)) between 2 and 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index shop_documents_shop_id_idx
  on public.shop_documents (shop_id);

alter table public.shop_documents enable row level security;
alter table public.shop_payout_accounts enable row level security;

create policy "Shop members and admins can view application documents"
  on public.shop_documents for select
  to authenticated
  using (public.is_shop_member(shop_id) or public.is_platform_admin());

create policy "Admins can review application documents"
  on public.shop_documents for update
  to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

create policy "Shop managers and admins can view payout accounts"
  on public.shop_payout_accounts for select
  to authenticated
  using (public.is_shop_manager(shop_id) or public.is_platform_admin());

create policy "Shop managers and admins can update payout accounts"
  on public.shop_payout_accounts for update
  to authenticated
  using (public.is_shop_manager(shop_id) or public.is_platform_admin())
  with check (public.is_shop_manager(shop_id) or public.is_platform_admin());

create or replace function public.is_current_user_email_verified()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users
    where id = (select auth.uid())
      and email_confirmed_at is not null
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
    nullif(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;

  insert into public.user_roles (user_id, role)
  values (new.id, 'client')
  on conflict (user_id, role) do nothing;

  return new;
end;
$$;

insert into public.user_roles (user_id, role)
select u.id, 'client'::public.app_role
from auth.users as u
where not exists (
  select 1
  from public.user_roles as ur
  where ur.user_id = u.id
);

create or replace function public.complete_required_profile(
  p_phone text,
  p_accept_terms boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Authentication is required';
  end if;

  if not public.is_current_user_email_verified() then
    raise exception 'Verify your email address before completing your profile';
  end if;

  if p_phone is null or char_length(trim(p_phone)) < 7 then
    raise exception 'A valid phone number is required';
  end if;

  if p_accept_terms is distinct from true then
    raise exception 'You must accept the terms and conditions';
  end if;

  update public.profiles
  set phone = trim(p_phone),
      terms_accepted_at = coalesce(terms_accepted_at, now())
  where id = (select auth.uid());

  if not found then
    raise exception 'User profile was not found';
  end if;
end;
$$;

create or replace function public.submit_shop_application(
  p_slug text,
  p_name text,
  p_category text,
  p_phone text,
  p_email text,
  p_tagline text,
  p_province text,
  p_district text,
  p_sector text,
  p_cell text,
  p_street text,
  p_landmark text,
  p_momo_merchant_code text,
  p_momo_account_name text,
  p_documents jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  applicant_id uuid := (select auth.uid());
  new_shop_id uuid;
  document jsonb;
  required_document_count integer;
begin
  if applicant_id is null then
    raise exception 'Authentication is required';
  end if;

  if not public.is_current_user_email_verified() then
    raise exception 'Verify your email address before applying';
  end if;

  if not exists (
    select 1
    from public.profiles
    where id = applicant_id
      and phone is not null
      and terms_accepted_at is not null
  ) then
    raise exception 'Complete your customer profile before applying';
  end if;

  if exists (
    select 1
    from public.shops
    where created_by = applicant_id
  ) then
    raise exception 'A shop application already exists for this account. Contact support if you need to update it.';
  end if;

  if p_name is null or char_length(trim(p_name)) not between 2 and 120 then
    raise exception 'Shop name must be between 2 and 120 characters';
  end if;

  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Shop URL is invalid';
  end if;

  if p_category is null or char_length(trim(p_category)) = 0 then
    raise exception 'Shop category is required';
  end if;

  if p_momo_merchant_code is null or char_length(trim(p_momo_merchant_code)) < 3
     or p_momo_account_name is null or char_length(trim(p_momo_account_name)) < 2 then
    raise exception 'MoMo merchant code and account name are required';
  end if;

  if p_documents is null or jsonb_typeof(p_documents) <> 'array'
     or jsonb_array_length(p_documents) <> 5 then
    raise exception 'All five required shop documents must be uploaded';
  end if;

  select count(distinct value ->> 'document_type')
  into required_document_count
  from jsonb_array_elements(p_documents)
  where value ->> 'document_type' in ('rdb', 'tin', 'store_photo', 'momo_proof', 'license');

  if required_document_count <> 5 then
    raise exception 'Required documents are missing or duplicated';
  end if;

  for document in
    select value from jsonb_array_elements(p_documents)
  loop
    if document ->> 'storage_path' is null
       or split_part(document ->> 'storage_path', '/', 1) <> applicant_id::text
       or split_part(document ->> 'storage_path', '/', 2) = ''
       or not exists (
         select 1
         from storage.objects
         where bucket_id = 'shop-documents'
           and name = document ->> 'storage_path'
       ) then
      raise exception 'Invalid shop document storage path';
    end if;
  end loop;

  insert into public.shops (
    created_by,
    slug,
    name,
    category,
    phone,
    email,
    tagline,
    province,
    district,
    sector,
    cell,
    street,
    landmark,
    status,
    is_verified
  )
  values (
    applicant_id,
    p_slug,
    trim(p_name),
    trim(p_category),
    nullif(trim(p_phone), ''),
    nullif(trim(p_email), ''),
    nullif(trim(p_tagline), ''),
    nullif(trim(p_province), ''),
    nullif(trim(p_district), ''),
    nullif(trim(p_sector), ''),
    nullif(trim(p_cell), ''),
    nullif(trim(p_street), ''),
    nullif(trim(p_landmark), ''),
    'pending',
    false
  )
  returning id into new_shop_id;

  insert into public.shop_payout_accounts (shop_id, merchant_code, account_name)
  values (new_shop_id, trim(p_momo_merchant_code), trim(p_momo_account_name));

  insert into public.shop_documents (shop_id, document_type, storage_path)
  select
    new_shop_id,
    (value ->> 'document_type')::public.shop_document_type,
    value ->> 'storage_path'
  from jsonb_array_elements(p_documents);

  return new_shop_id;
end;
$$;

create or replace function public.grant_seller_role_after_shop_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'active'
     and new.is_verified
     and (old.status <> 'active' or not old.is_verified) then
    insert into public.user_roles (user_id, role)
    values (new.created_by, 'seller')
    on conflict (user_id, role) do nothing;
  end if;

  return new;
end;
$$;

create trigger grant_seller_role_on_shop_approval
  after update of status, is_verified on public.shops
  for each row execute function public.grant_seller_role_after_shop_approval();

drop policy "Authenticated users can submit pending shops" on public.shops;

create or replace function public.protect_shop_review_fields()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (
    new.created_by,
    new.status,
    new.is_verified,
    new.rejection_reason,
    new.reviewed_at,
    new.reviewed_by
  ) is distinct from (
    old.created_by,
    old.status,
    old.is_verified,
    old.rejection_reason,
    old.reviewed_at,
    old.reviewed_by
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

create or replace function public.is_active_shop_manager(target_shop_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.shop_memberships as membership
    join public.shops as shop on shop.id = membership.shop_id
    where membership.shop_id = target_shop_id
      and membership.user_id = (select auth.uid())
      and membership.role in ('owner'::public.shop_member_role, 'manager'::public.shop_member_role)
      and shop.status = 'active'
      and shop.is_verified
  );
$$;

drop policy "Shop members can add products" on public.products;
drop policy "Shop members can update products" on public.products;
drop policy "Shop members can delete products" on public.products;

create policy "Active shop managers can add products"
  on public.products for insert
  to authenticated
  with check (public.is_active_shop_manager(shop_id) or public.is_platform_admin());

create policy "Active shop managers can update products"
  on public.products for update
  to authenticated
  using (public.is_active_shop_manager(shop_id) or public.is_platform_admin())
  with check (public.is_active_shop_manager(shop_id) or public.is_platform_admin());

create policy "Active shop managers can delete products"
  on public.products for delete
  to authenticated
  using (public.is_active_shop_manager(shop_id) or public.is_platform_admin());

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'shop-documents',
  'shop-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Applicants can upload their own shop documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'shop-documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and public.is_current_user_email_verified()
  );

create policy "Applicants and admins can read shop documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'shop-documents'
    and (
      split_part(name, '/', 1) = (select auth.uid())::text
      or public.is_platform_admin()
      or exists (
        select 1
        from public.shop_documents
        where shop_documents.storage_path = storage.objects.name
          and public.is_shop_member(shop_documents.shop_id)
      )
    )
  );

create policy "Applicants can remove their own unsubmitted documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'shop-documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
  );

revoke insert, update, delete on public.shops from authenticated;
grant update, delete on public.shops to authenticated;
revoke insert, update, delete on public.shop_documents from authenticated;
revoke insert, update, delete on public.shop_payout_accounts from authenticated;
revoke update on public.profiles from authenticated;
grant update (full_name, phone, avatar_path) on public.profiles to authenticated;
grant select, update on public.shop_documents to authenticated;
grant select, update on public.shop_payout_accounts to authenticated;

revoke all on function public.is_current_user_email_verified() from public;
revoke all on function public.complete_required_profile(text, boolean) from public;
revoke all on function public.submit_shop_application(
  text, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb
) from public;
revoke all on function public.is_active_shop_manager(uuid) from public;
revoke all on function public.grant_seller_role_after_shop_approval() from public, anon, authenticated;

grant execute on function public.is_current_user_email_verified() to authenticated;
grant execute on function public.complete_required_profile(text, boolean) to authenticated;
grant execute on function public.submit_shop_application(
  text, text, text, text, text, text, text, text, text, text, text, text, text, text, jsonb
) to authenticated;
grant execute on function public.is_active_shop_manager(uuid) to authenticated;
