create or replace function public.get_nearby_verified_shops(
  p_latitude double precision,
  p_longitude double precision
)
returns table (shop_id uuid, distance_km double precision)
language sql
stable
security invoker
set search_path = ''
as $$
  select s.id,
    6371 * acos(least(1::double precision, greatest(-1::double precision,
      sin(radians(p_latitude)) * sin(radians(s.latitude))
      + cos(radians(p_latitude)) * cos(radians(s.latitude))
      * cos(radians(s.longitude - p_longitude))
    ))) as distance_km
  from public.shops as s
  where s.status = 'active'
    and s.is_verified
    and s.latitude is not null
    and s.longitude is not null
  order by distance_km asc;
$$;

revoke all on function public.get_nearby_verified_shops(double precision, double precision) from public;
grant execute on function public.get_nearby_verified_shops(double precision, double precision) to anon, authenticated;
