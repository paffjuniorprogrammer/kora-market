export type RiderOrder = {
  id: string;
  order_number: string;
  status: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  delivery_fee_rwf: number;
  shop_id: string;
  shop_name?: string;
  shop_phone?: string;
  shop_address?: string;
  shop_latitude?: number | null;
  shop_longitude?: number | null;
  delivery_latitude: number | null;
  delivery_longitude: number | null;
  order_items: { product_name: string; quantity: number }[];
  offer_expires_at?: string | null;
};
