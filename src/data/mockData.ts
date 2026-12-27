import type { 
  Shop, 
  Product, 
  Rider, 
  Order, 
  WholesaleAccount, 
  DeliveryRuleConfig, 
  RiderWithdrawalRequest, 
  StaffMember, 
  MarketplaceAd, 
  SettlementRecord,
  ShopNotification
} from '../types';

export const INITIAL_SETTLEMENT_RECORDS: SettlementRecord[] = [];
export const INITIAL_SHOPS: Shop[] = [];
export const INITIAL_PRODUCTS: Product[] = [];
export const INITIAL_ORDERS: Order[] = [];
export const INITIAL_RIDERS: Rider[] = [];
export const INITIAL_WITHDRAWAL_REQUESTS: RiderWithdrawalRequest[] = [];
export const INITIAL_STAFF_MEMBERS: StaffMember[] = [];
export const INITIAL_MARKETPLACE_ADS: MarketplaceAd[] = [];
export const INITIAL_WHOLESALE: WholesaleAccount[] = [];
export const INITIAL_SHOP_NOTIFICATIONS: ShopNotification[] = [];

export const DEFAULT_DELIVERY_CONFIG: DeliveryRuleConfig = {
  salesCommissionPercent: 5.0,
  riderCommissionPercent: 2.0,
  deliveryBaseFee: 1500,
  ratePerKm: 350,
  ratePerKg: 150,
  supportPhone: '+250 788 999 000',
  supportWhatsapp: '+250 788 999 001',
  supportEmail: 'support@koramarket.rw',
  termsUrl: 'https://koramarket.rw/terms-and-conditions',
  privacyUrl: 'https://koramarket.rw/privacy-policy',
  refundPolicyUrl: 'https://koramarket.rw/refund-policy'
};
