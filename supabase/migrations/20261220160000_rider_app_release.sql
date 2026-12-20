alter table public.platform_settings
  add column if not exists rider_app_storage_path text;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('rider-app-releases','rider-app-releases',false,104857600,array['application/vnd.android.package-archive','application/octet-stream'])
on conflict (id) do update set public=false,file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Admins manage rider app releases" on storage.objects;
create policy "Admins manage rider app releases" on storage.objects
  for all to authenticated
  using (bucket_id='rider-app-releases' and public.is_platform_admin())
  with check (bucket_id='rider-app-releases' and public.is_platform_admin());

drop policy if exists "Approved riders download rider app" on storage.objects;
create policy "Approved riders download rider app" on storage.objects
  for select to authenticated
  using (
    bucket_id='rider-app-releases'
    and public.is_rider()
    and exists (select 1 from public.rider_applications ra
      where ra.user_id=(select auth.uid()) and ra.status='approved')
  );

create or replace function public.set_rider_app_release_path(p_path text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can publish the rider app'; end if;
  if p_path is null or char_length(p_path)>512
     or split_part(p_path,'/',1)<>'latest'
     or split_part(p_path,'/',2)='' or split_part(p_path,'/',3)<>''
     or lower(p_path) not like '%.apk'
     or not exists (select 1 from storage.objects where bucket_id='rider-app-releases' and name=p_path) then
    raise exception 'Upload a valid rider APK first';
  end if;
  update public.platform_settings set rider_app_storage_path=p_path,updated_at=now(),updated_by=(select auth.uid()) where singleton;
end $$;
revoke all on function public.set_rider_app_release_path(text) from public, anon;
grant execute on function public.set_rider_app_release_path(text) to authenticated;

create or replace function public.get_approved_rider_app_release_path()
returns text language plpgsql stable security definer set search_path = '' as $$
declare v_path text;
begin
  if not public.is_rider() or not exists (select 1 from public.rider_applications ra
    where ra.user_id=(select auth.uid()) and ra.status='approved') then
    raise exception 'The rider app download is available after your rider application is approved';
  end if;
  select rider_app_storage_path into v_path from public.platform_settings where singleton;
  if v_path is null then raise exception 'The rider app download is not available yet'; end if;
  return v_path;
end $$;
revoke all on function public.get_approved_rider_app_release_path() from public, anon;
grant execute on function public.get_approved_rider_app_release_path() to authenticated;
