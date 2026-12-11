-- Public images for approved marketplace shops. Verification documents stay
-- in the separate private shop-documents bucket.
alter table public.shops
  add column if not exists open_time text,
  add column if not exists close_time text,
  add column if not exists is_open boolean not null default true;

alter table public.shop_payout_accounts
  add column if not exists phone text;

insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'shop-media',
  'shop-media',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can view shop media" on storage.objects;
create policy "Anyone can view shop media"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'shop-media');

drop policy if exists "Active shop managers can upload shop media" on storage.objects;
create policy "Active shop managers can upload shop media"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'shop-media'
    and (
      public.is_platform_admin()
      or public.is_active_shop_manager(
        nullif(split_part(name, '/', 1), '')::uuid
      )
    )
  );

drop policy if exists "Active shop managers can update shop media" on storage.objects;
create policy "Active shop managers can update shop media"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'shop-media'
    and (
      public.is_platform_admin()
      or public.is_active_shop_manager(
        nullif(split_part(name, '/', 1), '')::uuid
      )
    )
  )
  with check (
    bucket_id = 'shop-media'
    and (
      public.is_platform_admin()
      or public.is_active_shop_manager(
        nullif(split_part(name, '/', 1), '')::uuid
      )
    )
  );

drop policy if exists "Active shop managers can delete shop media" on storage.objects;
create policy "Active shop managers can delete shop media"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'shop-media'
    and (
      public.is_platform_admin()
      or public.is_active_shop_manager(
        nullif(split_part(name, '/', 1), '')::uuid
      )
    )
  );
