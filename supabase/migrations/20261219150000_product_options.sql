alter table public.products
  add column if not exists available_sizes text[] not null default '{}',
  add column if not exists available_colors text[] not null default '{}';

create or replace function public.set_shop_product_options(
  p_product_id uuid,
  p_shop_id uuid,
  p_available_sizes text[] default '{}',
  p_available_colors text[] default '{}'
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_platform_admin() and not public.is_shop_manager(p_shop_id) then
    raise exception 'You are not allowed to update this shop product';
  end if;

  update public.products
  set available_sizes = coalesce(p_available_sizes, '{}'),
      available_colors = coalesce(p_available_colors, '{}')
  where id = p_product_id and shop_id = p_shop_id;

  if not found then
    raise exception 'Product not found in this shop';
  end if;
end;
$$;

revoke all on function public.set_shop_product_options(uuid, uuid, text[], text[]) from public;
grant execute on function public.set_shop_product_options(uuid, uuid, text[], text[]) to authenticated;
