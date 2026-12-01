create type public.rider_application_status as enum (
  'pending',
  'approved',
  'rejected'
);

create type public.rider_document_type as enum (
  'national_id',
  'driving_license',
  'police_clearance',
  'insurance',
  'bike_registration'
);

create table public.rider_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  phone text not null check (char_length(trim(phone)) >= 7),
  motorcycle_plate text not null unique check (char_length(trim(motorcycle_plate)) between 3 and 20),
  national_id_number text not null check (char_length(trim(national_id_number)) between 8 and 32),
  status public.rider_application_status not null default 'pending',
  rejection_reason text,
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.rider_application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.rider_applications(id) on delete cascade,
  document_type public.rider_document_type not null,
  storage_path text not null unique,
  created_at timestamptz not null default now(),
  unique (application_id, document_type)
);

create index rider_applications_status_created_idx
  on public.rider_applications (status, created_at);

alter table public.rider_applications enable row level security;
alter table public.rider_application_documents enable row level security;

create policy "Applicants and admins can read rider applications"
  on public.rider_applications for select
  to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin());

create policy "Applicants and admins can read rider application documents"
  on public.rider_application_documents for select
  to authenticated
  using (
    public.is_platform_admin()
    or exists (
      select 1
      from public.rider_applications as application
      where application.id = rider_application_documents.application_id
        and application.user_id = (select auth.uid())
    )
  );

create trigger set_rider_applications_updated_at
  before update on public.rider_applications
  for each row execute function public.set_updated_at();

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'rider-documents',
  'rider-documents',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Applicants can upload their own rider documents"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'rider-documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
    and public.is_current_user_email_verified()
  );

create policy "Applicants and admins can read rider documents"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'rider-documents'
    and (
      split_part(name, '/', 1) = (select auth.uid())::text
      or public.is_platform_admin()
    )
  );

create policy "Applicants can remove their own rider documents"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'rider-documents'
    and split_part(name, '/', 1) = (select auth.uid())::text
  );

create or replace function public.submit_rider_application(
  p_motorcycle_plate text,
  p_national_id_number text,
  p_documents jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  applicant_id uuid := (select auth.uid());
  applicant_name text;
  applicant_phone text;
  new_application_id uuid;
  document jsonb;
  required_document_count integer;
begin
  if applicant_id is null then
    raise exception 'Authentication is required';
  end if;

  if not public.is_current_user_email_verified() then
    raise exception 'Verify your email address before applying';
  end if;

  select full_name, phone
  into applicant_name, applicant_phone
  from public.profiles
  where id = applicant_id
    and terms_accepted_at is not null;

  if applicant_name is null or char_length(trim(applicant_name)) < 2
     or applicant_phone is null or char_length(trim(applicant_phone)) < 7 then
    raise exception 'Complete your customer profile before applying';
  end if;

  if exists (
    select 1
    from public.user_roles
    where user_id = applicant_id
      and role = 'rider'::public.app_role
  ) then
    raise exception 'Approved riders must use the Kora Rider mobile app';
  end if;

  if exists (
    select 1
    from public.rider_applications
    where user_id = applicant_id
  ) then
    raise exception 'A rider application already exists for this account';
  end if;

  if p_motorcycle_plate is null
     or char_length(trim(p_motorcycle_plate)) not between 3 and 20
     or p_national_id_number is null
     or char_length(trim(p_national_id_number)) not between 8 and 32 then
    raise exception 'Valid motorcycle plate and national ID number are required';
  end if;

  if p_documents is null or jsonb_typeof(p_documents) <> 'array'
     or jsonb_array_length(p_documents) <> 5 then
    raise exception 'All five required rider documents must be uploaded';
  end if;

  select count(distinct value ->> 'document_type')
  into required_document_count
  from jsonb_array_elements(p_documents)
  where value ->> 'document_type' in (
    'national_id',
    'driving_license',
    'police_clearance',
    'insurance',
    'bike_registration'
  );

  if required_document_count <> 5 then
    raise exception 'Required rider documents are missing or duplicated';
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
         where bucket_id = 'rider-documents'
           and name = document ->> 'storage_path'
       ) then
      raise exception 'Invalid rider document storage path';
    end if;
  end loop;

  insert into public.rider_applications (
    user_id,
    full_name,
    phone,
    motorcycle_plate,
    national_id_number
  )
  values (
    applicant_id,
    trim(applicant_name),
    trim(applicant_phone),
    upper(trim(p_motorcycle_plate)),
    trim(p_national_id_number)
  )
  returning id into new_application_id;

  insert into public.rider_application_documents (
    application_id,
    document_type,
    storage_path
  )
  select
    new_application_id,
    (value ->> 'document_type')::public.rider_document_type,
    value ->> 'storage_path'
  from jsonb_array_elements(p_documents);

  return new_application_id;
end;
$$;

create or replace function public.review_rider_application(
  p_application_id uuid,
  p_approve boolean,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application_user_id uuid;
begin
  if not public.is_platform_admin() then
    raise exception 'Only platform admins can review rider applications';
  end if;

  if p_approve is null then
    raise exception 'A review decision is required';
  end if;

  update public.rider_applications
  set status = case
        when p_approve then 'approved'::public.rider_application_status
        else 'rejected'::public.rider_application_status
      end,
      rejection_reason = case
        when p_approve then null
        else nullif(trim(p_rejection_reason), '')
      end,
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = p_application_id
    and status = 'pending'
  returning user_id into application_user_id;

  if application_user_id is null then
    raise exception 'Pending rider application was not found';
  end if;

  if p_approve then
    insert into public.user_roles (user_id, role)
    values (application_user_id, 'rider')
    on conflict (user_id, role) do nothing;
  end if;
end;
$$;

revoke insert, update, delete on public.rider_applications from authenticated;
revoke insert, update, delete on public.rider_application_documents from authenticated;
grant select on public.rider_applications, public.rider_application_documents to authenticated;

revoke all on function public.submit_rider_application(text, text, jsonb) from public;
revoke all on function public.review_rider_application(uuid, boolean, text) from public;
grant execute on function public.submit_rider_application(text, text, jsonb) to authenticated;
grant execute on function public.review_rider_application(uuid, boolean, text) to authenticated;
