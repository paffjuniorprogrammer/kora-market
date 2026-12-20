-- Preserve the existing shop application validation and allow applicants to
-- attach their live GPS pin for rider navigation.
create or replace function public.submit_shop_application_with_location(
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
  p_latitude double precision,
  p_longitude double precision,
  p_documents jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_shop_id uuid;
begin
  if (p_latitude is null) <> (p_longitude is null) then
    raise exception 'Provide both GPS coordinates or leave both empty';
  end if;
  if p_latitude is not null and (p_latitude not between -90 and 90 or p_longitude not between -180 and 180) then
    raise exception 'Shop GPS coordinates are invalid';
  end if;

  v_shop_id := public.submit_shop_application(
    p_slug, p_name, p_category, p_phone, p_email, p_tagline,
    p_province, p_district, p_sector, p_cell, p_street, p_landmark,
    p_momo_merchant_code, p_momo_account_name, p_documents
  );

  if p_latitude is not null then
    update public.shops
    set latitude = p_latitude,
        longitude = p_longitude,
        updated_at = now()
    where id = v_shop_id
      and created_by = (select auth.uid());
    if not found then
      raise exception 'Could not save the shop GPS location';
    end if;
  end if;

  return v_shop_id;
end;
$$;

revoke all on function public.submit_shop_application_with_location(
  text, text, text, text, text, text, text, text, text, text, text, text,
  text, text, double precision, double precision, jsonb
) from public, anon;
grant execute on function public.submit_shop_application_with_location(
  text, text, text, text, text, text, text, text, text, text, text, text,
  text, text, double precision, double precision, jsonb
) to authenticated;
