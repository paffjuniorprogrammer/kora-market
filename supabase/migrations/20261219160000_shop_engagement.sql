alter table public.shops
  add column if not exists view_count bigint not null default 0;

create table if not exists public.shop_reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  visitor_id uuid not null,
  rating integer not null check (rating between 1 and 5),
  review text check (char_length(coalesce(review, '')) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (shop_id, visitor_id)
);

create index if not exists shop_reviews_shop_id_idx on public.shop_reviews(shop_id);
alter table public.shop_reviews enable row level security;
grant select on public.shop_reviews to anon, authenticated;
create policy "Anyone can read shop reviews" on public.shop_reviews
  for select to anon, authenticated using (true);

create table if not exists public.shop_view_events (
  shop_id uuid not null references public.shops(id) on delete cascade,
  visitor_id uuid not null,
  viewed_on date not null default current_date,
  primary key (shop_id, visitor_id, viewed_on)
);

create or replace function public.record_shop_view(p_shop_id uuid, p_visitor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_visitor_id is null then raise exception 'Visitor identifier is required'; end if;
  insert into public.shop_view_events(shop_id, visitor_id)
  values (p_shop_id, p_visitor_id)
  on conflict do nothing;
  if found then
    update public.shops set view_count = view_count + 1 where id = p_shop_id and status = 'active' and is_verified;
  end if;
end;
$$;

create or replace function public.submit_shop_review(
  p_shop_id uuid,
  p_visitor_id uuid,
  p_rating integer,
  p_review text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_visitor_id is null then raise exception 'Visitor identifier is required'; end if;
  if p_rating is null or p_rating not between 1 and 5 then raise exception 'Choose a rating from 1 to 5'; end if;
  if char_length(coalesce(p_review, '')) > 1000 then raise exception 'Review must be 1000 characters or fewer'; end if;
  if not exists (select 1 from public.shops where id = p_shop_id and status = 'active' and is_verified) then
    raise exception 'This shop is not available for review';
  end if;
  insert into public.shop_reviews(shop_id, visitor_id, rating, review)
  values (p_shop_id, p_visitor_id, p_rating, nullif(trim(p_review), ''))
  on conflict (shop_id, visitor_id) do update
    set rating = excluded.rating, review = excluded.review, updated_at = now();
end;
$$;

revoke all on function public.record_shop_view(uuid, uuid) from public;
revoke all on function public.submit_shop_review(uuid, uuid, integer, text) from public;
grant execute on function public.record_shop_view(uuid, uuid) to anon, authenticated;
grant execute on function public.submit_shop_review(uuid, uuid, integer, text) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shops') then
      alter publication supabase_realtime add table public.shops;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'products') then
      alter publication supabase_realtime add table public.products;
    end if;
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shop_reviews') then
      alter publication supabase_realtime add table public.shop_reviews;
    end if;
  end if;
end;
$$;
