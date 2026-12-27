-- Durable platform settings, promotions, staff directory, settlements and push offers.
alter table public.shops add column if not exists commission_rate_percent numeric(5,2)
  check (commission_rate_percent is null or commission_rate_percent between 0 and 100);

create table if not exists public.platform_settings (
  singleton boolean primary key default true check (singleton),
  sales_commission_percent numeric(5,2) not null default 5 check (sales_commission_percent between 0 and 100),
  delivery_base_fee_rwf bigint not null default 1500 check (delivery_base_fee_rwf >= 0),
  rate_per_km_rwf bigint not null default 350 check (rate_per_km_rwf >= 0),
  rate_per_kg_rwf bigint not null default 150 check (rate_per_kg_rwf >= 0),
  support_phone text, support_whatsapp text, support_email text, terms_url text, privacy_url text, refund_policy_url text,
  updated_at timestamptz not null default now(), updated_by uuid references auth.users(id) on delete set null
);
insert into public.platform_settings(singleton) values (true) on conflict (singleton) do nothing;
alter table public.platform_settings enable row level security;
grant select on public.platform_settings to anon, authenticated;
drop policy if exists "Anyone can read public platform settings" on public.platform_settings;
drop policy if exists "Admins can update platform settings" on public.platform_settings;
create policy "Anyone can read public platform settings" on public.platform_settings for select to anon, authenticated using (singleton);
create policy "Admins can update platform settings" on public.platform_settings for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create or replace function public.set_platform_settings(
  p_sales_commission_percent numeric, p_delivery_base_fee_rwf bigint, p_rate_per_km_rwf bigint, p_rate_per_kg_rwf bigint,
  p_support_phone text, p_support_whatsapp text, p_support_email text, p_terms_url text, p_privacy_url text, p_refund_policy_url text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can update platform settings'; end if;
  if p_sales_commission_percent not between 0 and 100 or p_delivery_base_fee_rwf < 0 or p_rate_per_km_rwf < 0 or p_rate_per_kg_rwf < 0 then
    raise exception 'Platform rates and fees are invalid';
  end if;
  update public.platform_settings set sales_commission_percent=p_sales_commission_percent, delivery_base_fee_rwf=p_delivery_base_fee_rwf,
    rate_per_km_rwf=p_rate_per_km_rwf, rate_per_kg_rwf=p_rate_per_kg_rwf, support_phone=nullif(trim(p_support_phone),''),
    support_whatsapp=nullif(trim(p_support_whatsapp),''), support_email=nullif(trim(p_support_email),''), terms_url=nullif(trim(p_terms_url),''),
    privacy_url=nullif(trim(p_privacy_url),''), refund_policy_url=nullif(trim(p_refund_policy_url),''), updated_at=now(), updated_by=(select auth.uid())
    where singleton;
  update public.rider_dispatch_settings set delivery_base_fee_rwf=p_delivery_base_fee_rwf where singleton;
  if not found then raise exception 'Rider dispatch settings are missing'; end if;
end;
$$;
revoke all on function public.set_platform_settings(numeric,bigint,bigint,bigint,text,text,text,text,text,text) from public;
grant execute on function public.set_platform_settings(numeric,bigint,bigint,bigint,text,text,text,text,text,text) to authenticated;

create table if not exists public.marketplace_ads (
  id uuid primary key default gen_random_uuid(), title text not null check (char_length(trim(title)) between 1 and 160), subtitle text not null default '',
  badge text not null default 'Promotion', image_url text not null, target_type text not null check (target_type in ('shop','category','external')),
  target_value text not null default '', active boolean not null default true, clicks bigint not null default 0 check (clicks >= 0),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null
);
create index if not exists marketplace_ads_active_created_idx on public.marketplace_ads(active,created_at desc);
drop trigger if exists set_marketplace_ads_updated_at on public.marketplace_ads;
create trigger set_marketplace_ads_updated_at before update on public.marketplace_ads for each row execute function public.set_updated_at();
alter table public.marketplace_ads enable row level security;
grant select on public.marketplace_ads to anon,authenticated;
grant insert,update,delete on public.marketplace_ads to authenticated;
drop policy if exists "Public can read active marketplace ads" on public.marketplace_ads;
drop policy if exists "Admins can create marketplace ads" on public.marketplace_ads;
drop policy if exists "Admins can update marketplace ads" on public.marketplace_ads;
drop policy if exists "Admins can delete marketplace ads" on public.marketplace_ads;
create policy "Public can read active marketplace ads" on public.marketplace_ads for select to anon,authenticated using (active or public.is_platform_admin());
create policy "Admins can create marketplace ads" on public.marketplace_ads for insert to authenticated with check (public.is_platform_admin() and created_by=(select auth.uid()));
create policy "Admins can update marketplace ads" on public.marketplace_ads for update to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());
create policy "Admins can delete marketplace ads" on public.marketplace_ads for delete to authenticated using (public.is_platform_admin());
create or replace function public.track_marketplace_ad_click(p_ad_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.marketplace_ads set clicks=clicks+1 where id=p_ad_id and active;
$$;
revoke all on function public.track_marketplace_ad_click(uuid) from public;
grant execute on function public.track_marketplace_ad_click(uuid) to anon,authenticated;

create table if not exists public.platform_staff_members (
  id uuid primary key default gen_random_uuid(), full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  email text not null unique check (email=lower(trim(email))), phone text not null default '',
  role text not null check (role in ('Super Admin','Dispatcher','Support Agent','Operations Lead','Finance Auditor')),
  active boolean not null default true, permissions text[] not null default '{}', created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(), created_by uuid references auth.users(id) on delete set null
);
drop trigger if exists set_platform_staff_updated_at on public.platform_staff_members;
create trigger set_platform_staff_updated_at before update on public.platform_staff_members for each row execute function public.set_updated_at();
alter table public.platform_staff_members enable row level security;
grant select,insert,update,delete on public.platform_staff_members to authenticated;
drop policy if exists "Admins manage platform staff directory" on public.platform_staff_members;
create policy "Admins manage platform staff directory" on public.platform_staff_members for all to authenticated using (public.is_platform_admin()) with check (public.is_platform_admin());

create table if not exists public.shop_settlements (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references public.shops(id) on delete restrict,
  shop_name text not null, shop_code text not null, settlement_type text not null check (settlement_type in ('delivery_fees','commission')),
  amount_rwf bigint not null check (amount_rwf > 0), recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_by_name text not null, reference_note text, created_at timestamptz not null default now()
);
create index if not exists shop_settlements_created_idx on public.shop_settlements(created_at desc);
alter table public.shop_settlements enable row level security;
grant select on public.shop_settlements to authenticated;
drop policy if exists "Admins can read shop settlements" on public.shop_settlements;
create policy "Admins can read shop settlements" on public.shop_settlements for select to authenticated using (public.is_platform_admin());
create or replace function public.record_shop_settlement(p_shop_id uuid,p_settlement_type text,p_amount_rwf bigint,p_reference_note text default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid; v_shop_name text; v_shop_code text; v_actor_name text;
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can record settlements'; end if;
  if p_settlement_type not in ('delivery_fees','commission') or p_amount_rwf is null or p_amount_rwf<=0 then raise exception 'Settlement values are invalid'; end if;
  select name,slug into v_shop_name,v_shop_code from public.shops where id=p_shop_id;
  if not found then raise exception 'Shop was not found'; end if;
  select coalesce(full_name,'Platform Admin') into v_actor_name from public.profiles where id=(select auth.uid());
  insert into public.shop_settlements(shop_id,shop_name,shop_code,settlement_type,amount_rwf,recorded_by,recorded_by_name,reference_note)
    values(p_shop_id,v_shop_name,v_shop_code,p_settlement_type,p_amount_rwf,(select auth.uid()),coalesce(v_actor_name,'Platform Admin'),nullif(trim(p_reference_note),'')) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.record_shop_settlement(uuid,text,bigint,text) from public;
grant execute on function public.record_shop_settlement(uuid,text,bigint,text) to authenticated;

create or replace function public.set_shop_commission(p_shop_id uuid,p_commission_rate_percent numeric)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_platform_admin() then raise exception 'Only a platform admin can update shop commission'; end if;
  if p_commission_rate_percent is null or p_commission_rate_percent not between 0 and 100 then raise exception 'Commission rate must be between 0 and 100'; end if;
  update public.shops set commission_rate_percent=p_commission_rate_percent where id=p_shop_id;
  if not found then raise exception 'Shop was not found'; end if;
end;
$$;
revoke all on function public.set_shop_commission(uuid,numeric) from public;
grant execute on function public.set_shop_commission(uuid,numeric) to authenticated;

create table if not exists public.offer_push_subscriptions (
  id uuid primary key default gen_random_uuid(), visitor_id uuid not null, endpoint text not null unique check (endpoint ~ '^https://'),
  p256dh text not null check (char_length(p256dh) between 20 and 256), auth_key text not null check (char_length(auth_key) between 8 and 128),
  created_at timestamptz not null default now(), last_seen_at timestamptz not null default now()
);
create index if not exists offer_push_subscriptions_visitor_idx on public.offer_push_subscriptions(visitor_id);
alter table public.offer_push_subscriptions enable row level security;
create or replace function public.save_offer_push_subscription(p_visitor_id uuid,p_endpoint text,p_p256dh text,p_auth_key text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_visitor_id is null or p_endpoint is null or p_endpoint !~ '^https://' or char_length(p_endpoint)>2048
    or p_p256dh is null or char_length(p_p256dh) not between 20 and 256 or p_auth_key is null or char_length(p_auth_key) not between 8 and 128 then
    raise exception 'Invalid browser notification subscription';
  end if;
  insert into public.offer_push_subscriptions(visitor_id,endpoint,p256dh,auth_key,last_seen_at) values(p_visitor_id,p_endpoint,p_p256dh,p_auth_key,now())
    on conflict(endpoint) do update set visitor_id=excluded.visitor_id,p256dh=excluded.p256dh,auth_key=excluded.auth_key,last_seen_at=now();
end;
$$;
revoke all on function public.save_offer_push_subscription(uuid,text,text,text) from public;
grant execute on function public.save_offer_push_subscription(uuid,text,text,text) to anon,authenticated;

create table if not exists public.offer_push_events (
  id uuid primary key default gen_random_uuid(), product_id uuid not null references public.products(id) on delete cascade,
  product_updated_at timestamptz not null, product_name text not null, shop_name text not null,
  discount_percent numeric(5,2) not null check (discount_percent between 0.01 and 100),
  state text not null default 'pending' check (state in ('pending','processing','sent','failed')),
  attempt_count integer not null default 0, sent_count integer not null default 0, created_at timestamptz not null default now(), processed_at timestamptz,
  unique(product_id,product_updated_at)
);
alter table public.offer_push_events enable row level security;
create or replace function public.queue_marketplace_offer_push(p_product_id uuid)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_shop_id uuid; v_name text; v_shop_name text; v_discount numeric; v_status public.product_status; v_updated timestamptz; v_event_id uuid;
begin
  select p.shop_id,p.name,s.name,p.discount_percent,p.status,p.updated_at into v_shop_id,v_name,v_shop_name,v_discount,v_status,v_updated
    from public.products p join public.shops s on s.id=p.shop_id where p.id=p_product_id;
  if not found then raise exception 'Product was not found'; end if;
  if not (public.is_active_shop_manager(v_shop_id) or public.is_platform_admin()) then raise exception 'You cannot announce this product offer'; end if;
  if v_status<>'enabled' or coalesce(v_discount,0)<=0 or (select status from public.shops where id=v_shop_id)<>'active' then return null; end if;
  insert into public.offer_push_events(product_id,product_updated_at,product_name,shop_name,discount_percent)
    values(p_product_id,v_updated,v_name,v_shop_name,v_discount) on conflict(product_id,product_updated_at) do nothing returning id into v_event_id;
  if v_event_id is null then select id into v_event_id from public.offer_push_events where product_id=p_product_id and product_updated_at=v_updated; end if;
  return v_event_id;
end;
$$;
revoke all on function public.queue_marketplace_offer_push(uuid) from public;
grant execute on function public.queue_marketplace_offer_push(uuid) to authenticated;

create or replace function public.can_announce_marketplace_offer(p_product_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.products p
    where p.id=p_product_id and (public.is_active_shop_manager(p.shop_id) or public.is_platform_admin())
  );
$$;
revoke all on function public.can_announce_marketplace_offer(uuid) from public;
grant execute on function public.can_announce_marketplace_offer(uuid) to authenticated;
