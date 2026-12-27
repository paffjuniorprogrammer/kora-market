export interface Product {
  id: string;
  name: string;
  category: 'Vegetables' | 'Fruits' | 'Grains' | 'Pantry' | 'Fashion' | 'Electronics' | 'Health' | 'Home' | 'Beauty' | 'Drinks';
  price: number; // Selling price in RWF
  purchasePrice?: number; // Cost price in RWF
  stock: number;
  unit?: string;
  shopId: string;
  shopName: string;
  image: string;
  imageLetter?: string;
  gradient?: string;
  status: 'Enabled' | 'Disabled';
  discount?: string;
  description?: string;
  sizes?: string[];
  colors?: string[];
  images?: string[];
  variants?: ProductVariant[];
  rating?: number;
  reviewsCount?: number;
  isPopular?: boolean;
}

export interface ProductVariant {
  id?: string;
  sku?: string;
  attributes: Record<string, string>;
  price: number;
  stock: number;
  isAvailable: boolean;
  image?: string;
}

export interface Shop {
  id: string;
  name: string;
  tagline?: string;
  letter: string;
  image: string;
  bannerImage?: string;
  imagePath?: string;
  bannerImagePath?: string;
  gradient: string;
  location: string;
  district: string;
  category: string;
  rating: number;
  reviewsCount: number;
  viewCount?: number;
  openHours: string;
  openTime?: string; // e.g. "07:00"
  closeTime?: string; // e.g. "21:00"
  isOpen?: boolean;
  momoCode?: string;
  momoName?: string;
  momoPhone?: string; // e.g. "+250 788 123 456"
  promoBadge?: string;
  status: 'Active' | 'Pending' | 'Suspended' | 'Rejected';
  productsCount: number;
  phone: string;
  isVerified?: boolean;
  // Super Admin Management & Finance Fields
  code?: string; // e.g. "SHP-101"
  ownerName?: string;
  email?: string;
  totalEarnings?: number; // Total gross earnings processed in system (RWF)
  unremittedDeliveryFees?: number; // Delivery fees collected by shop not yet returned to agency for riders (RWF)
  unpaidCommission?: number; // Platform commission amount owed (RWF)
  commissionRate?: number; // e.g. 5%
  locationDetails?: {
    province: string;
    district: string;
    sector: string;
    cell: string;
    street: string;
    landmark: string;
    gpsCoordinates?: string;
  };
  documents?: {
    id: string;
    title: string;
    type: 'rdb' | 'id_card' | 'tin' | 'store_photo' | 'momo_proof' | 'license';
    fileUrl: string;
    verified: boolean;
    submittedAt: string;
  }[];
  appliedAt?: string;
  rejectionReason?: string;
  pausedReason?: string;
}

export interface SettlementRecord {
  id: string;
  shopId: string;
  shopCode: string;
  shopName: string;
  amount: number;
  type: 'delivery_fees' | 'commission';
  settledAt: string;
  recordedBy: string;
  status: 'Paid';
  referenceNote?: string;
}

export interface ShopNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  type: 'order' | 'payment' | 'stock' | 'system';
  read: boolean;
  orderId?: string;
}

export interface RiderDocument {
  title: string;
  type: 'nationalId' | 'drivingLicense' | 'policeClearance' | 'insurance' | 'bikeRegistration';
  documentNumber: string;
  issueDate: string;
  expiryDate?: string;
  status: 'Verified' | 'Pending Verification' | 'Expired';
  fileUrl: string;
}

export interface Rider {
  id: string;
  name: string;
  letter: string;
  motorcyclePlate: string;
  rating: number;
  tripsCount: number;
  status: 'Active' | 'On Delivery' | 'Offline';
  phone: string;
  isVerified: boolean;
  image?: string;
  walletBalance: number;
  totalEarnings: number;
  applicationStatus: 'Approved' | 'Pending' | 'Rejected';
  joinedDate: string;
  nationalIdNumber?: string;
  documents?: RiderDocument[];
}

export interface RiderWithdrawalRequest {
  id: string;
  riderId: string;
  riderName: string;
  riderPhone: string;
  amount: number;
  commissionRatePercent: number;
  commissionAmount: number;
  payoutAmount: number;
  momoNumber: string;
  requestedAt: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  proofUrl?: string;
  transactionRef?: string;
  processedAt?: string;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'Super Admin' | 'Dispatcher' | 'Support Agent' | 'Operations Lead' | 'Finance Auditor';
  status: 'Active' | 'Inactive';
  createdAt: string;
  lastLogin?: string;
  permissions?: string[];
}

export interface MarketplaceAd {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  imageUrl: string;
  targetType: 'shop' | 'category' | 'external';
  targetValue: string;
  active: boolean;
  clicks: number;
}

export type OrderStatus = 'Received' | 'Accepted' | 'Preparing' | 'Rider assigned' | 'Picked up' | 'Delivered' | 'Cancelled';

export interface OrderItem {
  product: Product;
  quantity: number;
  price: number;
  selectedSize?: string;
  selectedColor?: string;
  cartKey?: string;
  variantId?: string;
  selectedAttributes?: Record<string, string>;
  selectedImage?: string;
}

export type CartItem = OrderItem;

export interface Order {
  id: string;
  orderNumber: string;
  shopId: string;
  shopName: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  items: OrderItem[];
  itemsSubtotal: number;
  deliveryFee: number;
  totalPrice: number;
  placedTime: string;
  createdAt: string;
  status: OrderStatus;
  paymentStatus: 'Not paid' | 'Pending verification' | 'Paid' | 'Refunded';
  paymentProofUrl?: string;
  rider?: Rider;
  assignedRider?: { id: string; name: string; phone: string; motorcyclePlate: string };
  riderRating?: number;
  riderReview?: string;
  completedByCustomer?: boolean;
  notes?: string;
}

export interface WholesaleAccount {
  id: string;
  customerName: string;
  shopId: string;
  purchasesRecorded: number;
  paymentsRecorded: number;
  outstandingBalance: number;
  approvedCreditLimit: number;
  dueDate: string;
  status: 'Good standing' | 'Payment due' | 'Overdue';
}

export interface DeliveryRuleConfig {
  salesCommissionPercent: number;
  riderCommissionPercent: number;
  deliveryBaseFee: number;
  ratePerKm: number;
  ratePerKg: number;
  supportPhone?: string;
  supportWhatsapp?: string;
  supportEmail?: string;
  termsUrl?: string;
  riderAgreementUrl?: string;
  privacyUrl?: string;
  refundPolicyUrl?: string;
}

export interface PlatformWalletSummary {
  riderFundsBalance: number;
  commissionBalance: number;
  riderRemittancesReceived: number;
  riderPayoutsSent: number;
  commissionsReceived: number;
  pendingRiderPayouts: number;
}

export type UserRole = 'client' | 'seller' | 'admin';

export type ShopDocumentType = 'rdb' | 'tin' | 'store_photo' | 'momo_proof' | 'license';

export interface ShopApplicationDocument {
  type: ShopDocumentType;
  file: File;
}

export interface ShopApplicationInput {
  name: string;
  slug: string;
  category: string;
  phone: string;
  email: string;
  tagline: string;
  province: string;
  district: string;
  sector: string;
  cell: string;
  street: string;
  landmark: string;
  momoMerchantCode?: string;
  momoAccountName?: string;
  gpsCoordinates?: { latitude: number; longitude: number } | null;
  documents: ShopApplicationDocument[];
}

export type RiderApplicationStatus = 'Pending' | 'Approved' | 'Rejected';

export type RiderApplicationDocumentType =
  | 'national_id'
  | 'driving_license'
  | 'police_clearance'
  | 'insurance'
  | 'bike_registration';

export interface RiderApplicationDocument {
  type: RiderApplicationDocumentType;
  file: File;
}

export interface RiderApplication {
  id: string;
  userId: string;
  name: string;
  phone: string;
  motorcyclePlate: string;
  nationalIdNumber: string;
  status: RiderApplicationStatus;
  rejectionReason?: string;
  createdAt: string;
  documents: { type: RiderApplicationDocumentType; storagePath: string }[];
}

export interface RiderApplicationInput {
  motorcyclePlate: string;
  nationalIdNumber: string;
  agreementUrl: string;
  agreementAccepted: boolean;
  documents: RiderApplicationDocument[];
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  avatar?: string;
  shopId?: string;
  shopName?: string;
  momoNumber?: string;
  momoName?: string;
  gpsAddress?: string;
  gpsCoords?: { lat: number; lng: number };
  termsAcceptedAt?: string;
  shopApplicationStatus?: Shop['status'];
  shopApplicationId?: string;
  shopApplicationRejectionReason?: string;
  riderApplicationStatus?: RiderApplicationStatus;
  riderApplicationId?: string;
  riderApplicationRejectionReason?: string;
}

