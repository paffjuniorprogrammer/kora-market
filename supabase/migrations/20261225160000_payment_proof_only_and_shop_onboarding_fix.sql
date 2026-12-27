-- Customer payments are reviewed from an uploaded receipt; a transaction ID is optional.
alter table public.order_payment_proofs
  alter column transaction_reference drop not null;
alter table public.order_payment_proofs
  drop constraint if exists order_payment_proofs_transaction_reference_check;
alter table public.order_payment_proofs
  add constraint order_payment_proofs_transaction_reference_check
  check (transaction_reference is null or char_length(trim(transaction_reference)) between 3 and 100);

create or replace function public.submit_order_payment_proof(
  p_order_id uuid,
  p_transaction_reference text,
  p_storage_path text,
  p_amount_rwf bigint,
  p_payment_method text default 'momo'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_customer_id uuid := (select auth.uid());
  v_proof_id uuid;
  v_order_amount bigint;
  v_payment_status public.order_payment_status;
  v_order_status public.order_status;
  v_reference text := nullif(trim(p_transaction_reference), '');
  v_path text := nullif(trim(p_storage_path), '');
begin
  if v_customer_id is null then
    raise exception 'Authentication is required';
  end if;

  select o.total_price_rwf, o.payment_status, o.status
    into v_order_amount, v_payment_status, v_order_status
  from public.orders o
  where o.id = p_order_id and o.customer_id = v_customer_id
  for update;
  if not found then raise exception 'Order not found or access denied'; end if;
  if v_payment_status in ('paid', 'refunded') or v_order_status = 'cancelled' then
    raise exception 'This order cannot accept another payment proof';
  end if;
  if v_path is null or char_length(v_path) < 3
     or split_part(v_path, '/', 1) <> v_customer_id::text
     or not exists (
       select 1 from storage.objects
       where bucket_id = 'order-payment-proofs' and name = v_path
     ) then
    raise exception 'Upload a valid payment receipt image first';
  end if;
  if p_amount_rwf is distinct from v_order_amount then
    raise exception 'Payment amount does not match the order total';
  end if;

  insert into public.order_payment_proofs (
    order_id, uploaded_by, payment_method, transaction_reference,
    amount_rwf, storage_path, review_status
  ) values (
    p_order_id, v_customer_id,
    coalesce(nullif(trim(p_payment_method), ''), 'momo'), v_reference,
    v_order_amount, v_path, 'pending'
  ) returning id into v_proof_id;

  update public.orders
  set payment_status = 'pending_verification',
      payment_reference = v_reference,
      payment_proof_path = v_path
  where id = p_order_id;

  return v_proof_id;
end;
$$;
revoke all on function public.submit_order_payment_proof(uuid, text, text, bigint, text) from public, anon;
grant execute on function public.submit_order_payment_proof(uuid, text, text, bigint, text) to authenticated;

-- The old public catalogue RPC exposed shop payout codes to customers.
drop function if exists public.get_public_shop_payment_details();

-- Preserve the GPS requirement while implementing onboarding directly. The
-- former GPS wrapper called the legacy wrapper, which supplied null coordinates
-- and failed the GPS check. Merchant payout details are now optional.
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
  v_merchant_code text := nullif(trim(p_momo_merchant_code), '');
  v_account_name text := nullif(trim(p_momo_account_name), '');
begin
  if v_uid is null then raise exception 'Authentication is required'; end if;
  if not public.is_current_user_email_verified() then raise exception 'Verify your email address before applying'; end if;
  if not exists (select 1 from public.profiles where id = v_uid and phone is not null and terms_accepted_at is not null) then
    raise exception 'Complete your customer profile before applying';
  end if;
  if exists (select 1 from public.shops where created_by = v_uid) then
    raise exception 'A shop application already exists for this account. Contact support if you need to update it.';
  end if;
  if p_name is null or char_length(trim(p_name)) not between 2 and 120 then raise exception 'Shop name must be between 2 and 120 characters'; end if;
  if p_slug is null or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Shop URL is invalid'; end if;
  if p_category is null or char_length(trim(p_category)) = 0 then raise exception 'Shop category is required'; end if;
  if (v_merchant_code is null) <> (v_account_name is null) then
    raise exception 'Provide both payout account fields or leave both empty';
  end if;
  if v_merchant_code is not null and (char_length(v_merchant_code) < 3 or char_length(v_account_name) < 2) then
    raise exception 'Payout account details are invalid';
  end if;
  if p_latitude is null or p_longitude is null then raise exception 'Set the shop location with GPS or choose its Google Business listing'; end if;
  if p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then raise exception 'Shop GPS coordinates are invalid'; end if;
  if p_documents is null or jsonb_typeof(p_documents) <> 'array' or jsonb_array_length(p_documents) <> 3 then
    raise exception 'Upload the business registration, TIN, and storefront photo';
  end if;
  select count(distinct value ->> 'document_type') into v_document_count
  from jsonb_array_elements(p_documents)
  where value ->> 'document_type' in ('rdb', 'tin', 'store_photo');
  if v_document_count <> 3 then raise exception 'Required shop documents are missing or duplicated'; end if;
  for v_document in select value from jsonb_array_elements(p_documents) loop
    if v_document ->> 'storage_path' is null
       or split_part(v_document ->> 'storage_path', '/', 1) <> v_uid::text
       or split_part(v_document ->> 'storage_path', '/', 2) = ''
       or not exists (select 1 from storage.objects where bucket_id = 'shop-documents' and name = v_document ->> 'storage_path') then
      raise exception 'Invalid shop document storage path';
    end if;
  end loop;

  insert into public.shops (
    created_by, slug, name, category, phone, email, tagline,
    province, district, sector, cell, street, landmark, latitude, longitude, status, is_verified
  ) values (
    v_uid, trim(p_slug), trim(p_name), trim(p_category), nullif(trim(p_phone), ''),
    nullif(trim(p_email), ''), nullif(trim(p_tagline), ''), nullif(trim(p_province), ''),
    nullif(trim(p_district), ''), nullif(trim(p_sector), ''), nullif(trim(p_cell), ''),
    nullif(trim(p_street), ''), nullif(trim(p_landmark), ''), p_latitude, p_longitude, 'pending', false
  ) returning id into v_shop_id;

  if v_merchant_code is not null then
    insert into public.shop_payout_accounts (shop_id, merchant_code, account_name)
    values (v_shop_id, v_merchant_code, v_account_name);
  end if;
  insert into public.shop_documents (shop_id, document_type, storage_path)
  select v_shop_id, (value ->> 'document_type')::public.shop_document_type, value ->> 'storage_path'
  from jsonb_array_elements(p_documents);
  return v_shop_id;
end;
$$;
revoke all on function public.submit_shop_application_with_location(text,text,text,text,text,text,text,text,text,text,text,text,text,text,double precision,double precision,jsonb) from public, anon;
grant execute on function public.submit_shop_application_with_location(text,text,text,text,text,text,text,text,text,text,text,text,text,text,double precision,double precision,jsonb) to authenticated;
