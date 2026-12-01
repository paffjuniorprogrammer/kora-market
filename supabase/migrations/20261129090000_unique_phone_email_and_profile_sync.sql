-- Fix client phone storage in handle_new_user, enforce unique phone & email,
-- and provide a safe availability check RPC without leaking user records.

-- 1. Add email column to public.profiles (if missing) for fast uniqueness & sync
alter table public.profiles
  add column if not exists email text;

-- 2. Backfill email and phone from auth.users for existing accounts where missing
update public.profiles as p
set
  email = coalesce(nullif(trim(p.email), ''), lower(trim(u.email))),
  phone = coalesce(
    nullif(trim(p.phone), ''),
    nullif(trim(u.phone), ''),
    nullif(trim(u.raw_user_meta_data ->> 'phone'), '')
  ),
  updated_at = now()
from auth.users as u
where p.id = u.id
  and (
    p.email is null or trim(p.email) = ''
    or p.phone is null or trim(p.phone) = ''
  );

-- 3. Clear duplicate email/phone values on newer duplicate rows so unique indexes can be created cleanly
with ranked_emails as (
  select
    id,
    row_number() over (
      partition by lower(trim(email))
      order by created_at asc, id asc
    ) as rn
  from public.profiles
  where email is not null and trim(email) <> ''
)
update public.profiles as p
set email = null, updated_at = now()
from ranked_emails as r
where p.id = r.id and r.rn > 1;

with ranked_phones as (
  select
    id,
    row_number() over (
      partition by regexp_replace(trim(phone), '[\s\-\(\)]', '', 'g')
      order by created_at asc, id asc
    ) as rn
  from public.profiles
  where phone is not null and trim(phone) <> ''
)
update public.profiles as p
set phone = null, updated_at = now()
from ranked_phones as r
where p.id = r.id and r.rn > 1;

-- 4. Enforce unique normalized email & phone on public.profiles
create unique index if not exists idx_profiles_unique_email
  on public.profiles (lower(trim(email)))
  where email is not null and trim(email) <> '';

create unique index if not exists idx_profiles_unique_phone
  on public.profiles (regexp_replace(trim(phone), '[\s\-\(\)]', '', 'g'))
  where phone is not null and trim(phone) <> '';

-- 4. Update handle_new_user() trigger to store phone from raw_user_meta_data AND email
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text;
  v_full_name text;
  v_email text;
begin
  v_full_name := nullif(trim(new.raw_user_meta_data ->> 'full_name'), '');
  v_phone := coalesce(
    nullif(trim(new.phone), ''),
    nullif(trim(new.raw_user_meta_data ->> 'phone'), '')
  );
  v_email := nullif(lower(trim(new.email)), '');

  insert into public.profiles (id, full_name, phone, email)
  values (new.id, v_full_name, v_phone, v_email)
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    phone = coalesce(excluded.phone, public.profiles.phone),
    email = coalesce(excluded.email, public.profiles.email),
    updated_at = now();

  return new;
end;
$$;

-- 5. Safe availability check RPC (returns only booleans, never leaks user data)
create or replace function public.check_account_availability(
  p_email text,
  p_phone text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_clean_email text := lower(trim(coalesce(p_email, '')));
  v_clean_phone text := regexp_replace(trim(coalesce(p_phone, '')), '[\s\-\(\)]', '', 'g');
  v_email_taken boolean := false;
  v_phone_taken boolean := false;
begin
  if v_clean_email <> '' then
    select exists(
      select 1 from auth.users where lower(trim(email)) = v_clean_email
      union all
      select 1 from public.profiles where lower(trim(email)) = v_clean_email
    ) into v_email_taken;
  end if;

  if v_clean_phone <> '' then
    select exists(
      select 1 from public.profiles
      where regexp_replace(trim(phone), '[\s\-\(\)]', '', 'g') = v_clean_phone
    ) into v_phone_taken;
  end if;

  return jsonb_build_object(
    'email_available', not v_email_taken,
    'phone_available', not v_phone_taken
  );
end;
$$;

revoke all on function public.check_account_availability(text, text) from public;
grant execute on function public.check_account_availability(text, text) to anon, authenticated;
