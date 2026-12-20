alter table public.platform_settings
  add column if not exists rider_agreement_url text;

alter table public.rider_applications
  add column if not exists agreement_url text,
  add column if not exists agreement_accepted_at timestamptz;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rider-agreements', 'rider-agreements', true, 10485760, array['application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Admins manage rider agreements" on storage.objects;
create policy "Admins manage rider agreements" on storage.objects
  for all to authenticated
  using (bucket_id = 'rider-agreements' and public.is_platform_admin())
  with check (bucket_id = 'rider-agreements' and public.is_platform_admin());

create or replace function public.set_rider_agreement_url(p_url text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can update the rider agreement'; end if;
  if p_url is null or p_url !~ '^https://' or char_length(p_url) > 2048 then
    raise exception 'Upload a valid rider agreement PDF first';
  end if;
  update public.platform_settings set rider_agreement_url = p_url,
    updated_at = now(), updated_by = (select auth.uid()) where singleton;
end;
$$;
revoke all on function public.set_rider_agreement_url(text) from public, anon;
grant execute on function public.set_rider_agreement_url(text) to authenticated;

-- Shop applications now require the business registration, TIN, and storefront
-- photo. GPS is optional; the written location remains available as a fallback.
create or replace function public.submit_shop_application_with_location(
  p_slug text, p_name text, p_category text, p_phone text, p_email text,
  p_tagline text, p_province text, p_district text, p_sector text, p_cell text,
  p_street text, p_landmark text, p_momo_merchant_code text, p_momo_account_name text,
  p_latitude double precision, p_longitude double precision, p_documents jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_shop_id uuid;
  v_document jsonb;
  v_document_count integer;
begin
  if v_uid is null then raise exception 'Authentication is required'; end if;
  if not public.is_current_user_email_verified() then raise exception 'Verify your email address before applying'; end if;
  if not exists (select 1 from public.profiles where id=v_uid and phone is not null and terms_accepted_at is not null) then
    raise exception 'Complete your customer profile before applying';
  end if;
  if exists (select 1 from public.shops where created_by=v_uid) then
    raise exception 'A shop application already exists for this account. Contact support if you need to update it.';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 2 and 120 then raise exception 'Shop name must be between 2 and 120 characters'; end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Shop URL is invalid'; end if;
  if p_category is null or char_length(trim(p_category)) = 0 then raise exception 'Shop category is required'; end if;
  if p_momo_merchant_code is null or char_length(trim(p_momo_merchant_code)) < 3
     or p_momo_account_name is null or char_length(trim(p_momo_account_name)) < 2 then
    raise exception 'MoMo Pay code and account name are required';
  end if;
  if (p_latitude is null) <> (p_longitude is null) then raise exception 'Provide both GPS coordinates or leave both empty'; end if;
  if p_latitude is not null and (p_latitude not between -90 and 90 or p_longitude not between -180 and 180) then raise exception 'Shop GPS coordinates are invalid'; end if;
  if p_documents is null or jsonb_typeof(p_documents) <> 'array' or jsonb_array_length(p_documents) <> 3 then
    raise exception 'Upload the business registration, TIN, and storefront photo';
  end if;
  select count(distinct value ->> 'document_type') into v_document_count
  from jsonb_array_elements(p_documents)
  where value ->> 'document_type' in ('rdb','tin','store_photo');
  if v_document_count <> 3 then raise exception 'Required shop documents are missing or duplicated'; end if;
  for v_document in select value from jsonb_array_elements(p_documents) loop
    if v_document ->> 'storage_path' is null
       or split_part(v_document ->> 'storage_path','/',1) <> v_uid::text
       or split_part(v_document ->> 'storage_path','/',2) = ''
       or not exists (select 1 from storage.objects where bucket_id='shop-documents' and name=v_document ->> 'storage_path') then
      raise exception 'Invalid shop document storage path';
    end if;
  end loop;
  insert into public.shops (created_by,slug,name,category,phone,email,tagline,province,district,sector,cell,street,landmark,latitude,longitude,status,is_verified)
  values (v_uid,trim(p_slug),trim(p_name),trim(p_category),nullif(trim(p_phone),''),nullif(trim(p_email),''),nullif(trim(p_tagline),''),
    nullif(trim(p_province),''),nullif(trim(p_district),''),nullif(trim(p_sector),''),nullif(trim(p_cell),''),
    nullif(trim(p_street),''),nullif(trim(p_landmark),''),p_latitude,p_longitude,'pending',false)
  returning id into v_shop_id;
  insert into public.shop_payout_accounts (shop_id,merchant_code,account_name)
    values (v_shop_id,trim(p_momo_merchant_code),trim(p_momo_account_name));
  insert into public.shop_documents (shop_id,document_type,storage_path)
    select v_shop_id,(value ->> 'document_type')::public.shop_document_type,value ->> 'storage_path'
    from jsonb_array_elements(p_documents);
  return v_shop_id;
end;
$$;

create or replace function public.submit_shop_application(
  p_slug text,p_name text,p_category text,p_phone text,p_email text,p_tagline text,
  p_province text,p_district text,p_sector text,p_cell text,p_street text,p_landmark text,
  p_momo_merchant_code text,p_momo_account_name text,p_documents jsonb
)
returns uuid language sql security definer set search_path = '' as $$
  select public.submit_shop_application_with_location(p_slug,p_name,p_category,p_phone,p_email,p_tagline,
    p_province,p_district,p_sector,p_cell,p_street,p_landmark,p_momo_merchant_code,p_momo_account_name,null,null,p_documents);
$$;
revoke all on function public.submit_shop_application_with_location(text,text,text,text,text,text,text,text,text,text,text,text,text,text,double precision,double precision,jsonb) from public, anon;
grant execute on function public.submit_shop_application_with_location(text,text,text,text,text,text,text,text,text,text,text,text,text,text,double precision,double precision,jsonb) to authenticated;
revoke all on function public.submit_shop_application(text,text,text,text,text,text,text,text,text,text,text,text,text,text,jsonb) from public, anon;
grant execute on function public.submit_shop_application(text,text,text,text,text,text,text,text,text,text,text,text,text,text,jsonb) to authenticated;

-- Rider applicants now submit identity, driving licence, and insurance only.
create or replace function public.submit_rider_application(
  p_motorcycle_plate text, p_national_id_number text, p_documents jsonb
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := (select auth.uid());
  v_name text;
  v_phone text;
  v_application_id uuid;
  v_document jsonb;
  v_document_count integer;
begin
  if v_uid is null then raise exception 'Authentication is required'; end if;
  if not public.is_current_user_email_verified() then raise exception 'Verify your email address before applying'; end if;
  select full_name,phone into v_name,v_phone from public.profiles where id=v_uid and terms_accepted_at is not null;
  if v_name is null or char_length(trim(v_name))<2 or v_phone is null or char_length(trim(v_phone))<7 then
    raise exception 'Complete your customer profile before applying';
  end if;
  if exists (select 1 from public.user_roles where user_id=v_uid and role='rider'::public.app_role) then
    raise exception 'Approved riders must use the Kora Rider mobile app';
  end if;
  if exists (select 1 from public.rider_applications where user_id=v_uid) then raise exception 'A rider application already exists for this account'; end if;
  if p_motorcycle_plate is null or char_length(trim(p_motorcycle_plate)) not between 3 and 20
     or p_national_id_number is null or char_length(trim(p_national_id_number)) not between 8 and 32 then
    raise exception 'Valid motorcycle plate and national ID number are required';
  end if;
  if p_documents is null or jsonb_typeof(p_documents)<>'array' or jsonb_array_length(p_documents)<>3 then
    raise exception 'Upload the national ID, driving licence, and motorcycle insurance';
  end if;
  select count(distinct value ->> 'document_type') into v_document_count
  from jsonb_array_elements(p_documents) where value ->> 'document_type' in ('national_id','driving_license','insurance');
  if v_document_count<>3 then raise exception 'Required rider documents are missing or duplicated'; end if;
  for v_document in select value from jsonb_array_elements(p_documents) loop
    if v_document ->> 'storage_path' is null
       or split_part(v_document ->> 'storage_path','/',1)<>v_uid::text
       or split_part(v_document ->> 'storage_path','/',2)=''
       or not exists (select 1 from storage.objects where bucket_id='rider-documents' and name=v_document ->> 'storage_path') then
      raise exception 'Invalid rider document storage path';
    end if;
  end loop;
  insert into public.rider_applications(user_id,full_name,phone,motorcycle_plate,national_id_number)
    values(v_uid,trim(v_name),trim(v_phone),upper(trim(p_motorcycle_plate)),trim(p_national_id_number))
    returning id into v_application_id;
  insert into public.rider_application_documents(application_id,document_type,storage_path)
    select v_application_id,(value ->> 'document_type')::public.rider_document_type,value ->> 'storage_path'
    from jsonb_array_elements(p_documents);
  return v_application_id;
end;
$$;

create or replace function public.submit_rider_application_with_agreement(
  p_motorcycle_plate text,p_national_id_number text,p_documents jsonb,p_agreement_url text,p_agreement_accepted boolean
)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_url text; v_application_id uuid;
begin
  select rider_agreement_url into v_url from public.platform_settings where singleton;
  if v_url is null or p_agreement_url is distinct from v_url or p_agreement_accepted is not true then
    raise exception 'Read the current rider agreement before submitting your application';
  end if;
  v_application_id := public.submit_rider_application(p_motorcycle_plate,p_national_id_number,p_documents);
  update public.rider_applications set agreement_url=v_url,agreement_accepted_at=now()
    where id=v_application_id and user_id=(select auth.uid());
  return v_application_id;
end;
$$;
revoke all on function public.submit_rider_application(text,text,jsonb) from public, anon, authenticated;
revoke all on function public.submit_rider_application_with_agreement(text,text,jsonb,text,boolean) from public, anon;
grant execute on function public.submit_rider_application_with_agreement(text,text,jsonb,text,boolean) to authenticated;
