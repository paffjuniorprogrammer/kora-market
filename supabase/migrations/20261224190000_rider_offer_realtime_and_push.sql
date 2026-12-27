-- Rider offers must be published for the rider app's Postgres Changes channel.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rider_order_offers') then
      alter publication supabase_realtime add table public.rider_order_offers;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'rider_profiles') then
      alter publication supabase_realtime add table public.rider_profiles;
    end if;
  end if;
end $$;

-- Expo push tokens are private to their owning approved rider.
create table if not exists public.rider_push_tokens (
  token text primary key check (char_length(token) between 20 and 512),
  rider_id uuid not null references auth.users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
create index if not exists rider_push_tokens_rider_idx on public.rider_push_tokens(rider_id);
alter table public.rider_push_tokens enable row level security;
revoke all on public.rider_push_tokens from anon, authenticated;

create or replace function public.register_rider_push_token(p_token text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_rider() then raise exception 'Only approved riders can register notification devices'; end if;
  if p_token is null or char_length(p_token) not between 20 and 512 then raise exception 'Invalid notification token'; end if;
  insert into public.rider_push_tokens(token, rider_id, updated_at)
  values (p_token, (select auth.uid()), now())
  on conflict (token) do update set rider_id = excluded.rider_id, updated_at = now();
end $$;
revoke all on function public.register_rider_push_token(text) from public, anon;
grant execute on function public.register_rider_push_token(text) to authenticated;

create or replace function public.remove_rider_push_token(p_token text)
returns void language sql security definer set search_path = '' as $$
  delete from public.rider_push_tokens where token = p_token and rider_id = (select auth.uid());
$$;
revoke all on function public.remove_rider_push_token(text) from public, anon;
grant execute on function public.remove_rider_push_token(text) to authenticated;
