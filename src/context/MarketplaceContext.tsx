import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { 
  Shop, 
  Product, 
  Order, 
  OrderStatus, 
  CartItem, 
  WholesaleAccount, 
  DeliveryRuleConfig, 
  User, 
  UserRole, 
  ShopNotification,
  Rider,
  RiderWithdrawalRequest,
  StaffMember,
  MarketplaceAd,
  SettlementRecord,
  ShopApplicationInput,
  RiderApplication,
  RiderApplicationInput
} from '../types';
import { 
  INITIAL_SHOPS, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_WHOLESALE, 
  DEFAULT_DELIVERY_CONFIG, 
  INITIAL_SHOP_NOTIFICATIONS,
  INITIAL_RIDERS,
  INITIAL_STAFF_MEMBERS,
  INITIAL_MARKETPLACE_ADS,
  INITIAL_SETTLEMENT_RECORDS
} from '../data/mockData';
import { getSupabaseClient, supabase } from '../lib/supabase';
import type { User as SupabaseAuthUser } from '@supabase/supabase-js';

export type ActivePage = 'home' | 'shops' | 'shop-detail' | 'orders' | 'profile' | 'help' | 'seller' | 'admin';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

const blobFromDataUrl = (dataUrl: string): Blob => {
  const separator = dataUrl.indexOf(',');
  if (!dataUrl.startsWith('data:') || separator < 0) {
    throw new Error('The selected image could not be read. Choose it again and retry.');
  }

  const metadata = dataUrl.slice(0, separator);
  const mimeType = /^data:([^;,]+)/i.exec(metadata)?.[1] || 'application/octet-stream';
  const payload = dataUrl.slice(separator + 1);
  try {
    if (/;base64/i.test(metadata)) {
      const binary = atob(payload);
      const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
      return new Blob([bytes.buffer], { type: mimeType });
    }
    return new Blob([decodeURIComponent(payload)], { type: mimeType });
  } catch {
    throw new Error('The selected image data is invalid. Choose the image again and retry.');
  }
};

const optimizeUploadImage = async (blob: Blob, maxEdge = 1400): Promise<Blob> => {
  if (typeof createImageBitmap !== 'function') return blob;
  const bitmap = await createImageBitmap(blob);
  try {
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && blob.size <= 700 * 1024 && blob.type === 'image/webp') return blob;
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext('2d');
    if (!context) return blob;
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((result) => {
      if (result) resolve(result);
      else reject(new Error('The image could not be optimized. Choose a different image and retry.'));
    }, 'image/webp', 0.82));
  } finally {
    bitmap.close();
  }
};

interface MarketplaceContextType {
  // Navigation & View
  currentPage: ActivePage;
  setCurrentPage: (page: ActivePage) => void;
  selectedShopId: string;
  setSelectedShopId: (shopId: string) => void;
  navigateToShop: (shopId: string) => void;

  // Authentication & Portals
  currentUser: User | null;
  authLoading: boolean;
  backendStatus: 'not-configured' | 'connecting' | 'ready' | 'error';
  profileCompletionRequired: boolean;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authTargetRole: UserRole | null;
  openLoginModal: (targetRole?: UserRole) => void;
  closeLoginModal: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerClient: (name: string, email: string, phone: string, password: string) => Promise<boolean>;
  signInWithGoogle: () => Promise<void>;
  completeRequiredProfile: (phone: string, acceptTerms: boolean) => Promise<void>;
  logoutUser: () => Promise<void>;
  isShopApplicationModalOpen: boolean;
  openShopApplicationModal: () => void;
  closeShopApplicationModal: () => void;
  submitShopApplication: (input: ShopApplicationInput) => Promise<void>;
  getShopApplicationDocuments: (shopId: string) => Promise<NonNullable<Shop['documents']>>;
  isRiderApplicationModalOpen: boolean;
  openRiderApplicationModal: () => void;
  closeRiderApplicationModal: () => void;
  submitRiderApplication: (input: RiderApplicationInput) => Promise<void>;
  riderApplications: RiderApplication[];
  refreshMarketplaceData: () => Promise<void>;
  reviewRiderApplication: (applicationId: string, approve: boolean, reason?: string) => Promise<void>;
  openRiderApplicationDocument: (storagePath: string) => Promise<void>;
  supabaseConfigured: boolean;

  // Search & Filter & Location
  selectedLocation: string;
  setSelectedLocation: (loc: string) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  activeCategory: string;
  setActiveCategory: (cat: string) => void;

  // Data
  shops: Shop[];
  products: Product[];
  orders: Order[];
  wholesaleAccounts: WholesaleAccount[];
  deliveryRules: DeliveryRuleConfig;
  notifications: ShopNotification[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;

  // Cart
  cart: CartItem[];
  isCartOpen: boolean;
  setIsCartOpen: (open: boolean) => void;
  addToCart: (product: Product, quantity?: number) => void;
  removeFromCart: (productId: string) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  cartTotalCount: number;
  cartSubtotal: number;
  cartDeliveryFee: number;
  cartGrandTotal: number;

  // Actions
  uploadPaymentProofModalOrder: Order | null;
  setUploadPaymentProofModalOrder: (order: Order | null) => void;
  submitPaymentProof: (orderId: string, proofName: string, transactionRef?: string, amountRwf?: number) => Promise<void> | void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  markOrderPaid: (orderId: string) => void;
  rejectPaymentProof: (orderId: string, reason?: string) => Promise<void> | void;
  cancelOrder: (orderId: string) => void;
  refundOrder: (orderId: string) => void;
  toggleProductStatus: (productId: string) => Promise<void>;
  updateProduct: (productId: string, updatedFields: Partial<Product>) => Promise<void>;
  deleteProduct: (productId: string) => Promise<void>;
  updateShopStatus: (shopId: string, status: Shop['status']) => void;
  updateShopSettings: (shopId: string, settings: Partial<Shop>) => Promise<void>;
  updateDeliveryRules: (newRules: DeliveryRuleConfig) => Promise<void>;
  addNewProduct: (productData: Partial<Product>) => Promise<void>;
  recordWholesaleRepayment: (accountId: string, amount: number) => void;
  checkoutCart: (customerName: string, phone: string, address: string, notes?: string, gpsCoords?: { lat: number; lng: number }) => Promise<Order | null> | Order | null;
  completeOrderByCustomer: (orderId: string, rating?: number, review?: string) => Promise<void>;
  rateRider: (orderId: string, rating: number, review?: string) => Promise<void>;
  updateUserProfile: (updates: Partial<User>) => void;
  loadOrders: (viewer?: User | null) => Promise<void>;

  // Platform & Super Admin Management
  riders: Rider[];
  riderWithdrawals: RiderWithdrawalRequest[];
  staffMembers: StaffMember[];
  marketplaceAds: MarketplaceAd[];
  settlementRecords: SettlementRecord[];
  assignRiderToOrder: (orderId: string, riderId: string) => void;
  removeRiderFromOrder: (orderId: string) => void;
  approveRiderApplication: (riderId: string) => void;
  rejectRiderApplication: (riderId: string) => void;
  approveRiderWithdrawal: (withdrawalId: string, proofUrl?: string, transactionRef?: string) => Promise<void>;
  rejectRiderWithdrawal: (withdrawalId: string) => Promise<void>;
  addStaffMember: (staff: Omit<StaffMember, 'id' | 'createdAt'>) => void;
  toggleStaffStatus: (id: string) => void;
  addMarketplaceAd: (ad: Omit<MarketplaceAd, 'id' | 'clicks'>) => void;
  toggleMarketplaceAd: (id: string) => void;
  deleteMarketplaceAd: (id: string) => void;
  updateShopCommission: (shopId: string, commissionRate: number) => void;
  updateStaffPermissions: (id: string, permissions: string[]) => void;
  togglePauseShop: (shopId: string) => void;
  deleteShop: (shopId: string) => void;
  approveShopApplication: (shopId: string) => Promise<void>;
  rejectShopApplication: (shopId: string, reason: string) => Promise<void>;
  settleShopBalance: (shopId: string, type: 'delivery_fees' | 'commission', amount: number, note?: string) => void;

  // Toast
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPageRaw] = useState<ActivePage>('home');
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('Musanze, Rwanda');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(Boolean(supabase));
  const [backendStatus, setBackendStatus] = useState<'not-configured' | 'connecting' | 'ready' | 'error'>(
    supabase ? 'connecting' : 'not-configured'
  );
  const [profileCompletionRequired, setProfileCompletionRequired] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authTargetRole, setAuthTargetRole] = useState<UserRole | null>(null);
  const [isShopApplicationModalOpen, setIsShopApplicationModalOpen] = useState(false);
  const [isRiderApplicationModalOpen, setIsRiderApplicationModalOpen] = useState(false);
  const [riderApplications, setRiderApplications] = useState<RiderApplication[]>([]);
  const supabaseConfigured = Boolean(supabase);

  const [shops, setShops] = useState<Shop[]>(INITIAL_SHOPS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [wholesaleAccounts, setWholesaleAccounts] = useState<WholesaleAccount[]>(INITIAL_WHOLESALE);
  const [deliveryRules, setDeliveryRules] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_CONFIG);
  const [notifications, setNotifications] = useState<ShopNotification[]>(INITIAL_SHOP_NOTIFICATIONS);
  const [riders, setRiders] = useState<Rider[]>(INITIAL_RIDERS);
  const [riderWithdrawals, setRiderWithdrawals] = useState<RiderWithdrawalRequest[]>([]);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(INITIAL_STAFF_MEMBERS);
  const [marketplaceAds, setMarketplaceAds] = useState<MarketplaceAd[]>(INITIAL_MARKETPLACE_ADS);
  const [settlementRecords, setSettlementRecords] = useState<SettlementRecord[]>(INITIAL_SETTLEMENT_RECORDS);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [uploadPaymentProofModalOrder, setUploadPaymentProofModalOrder] = useState<Order | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  // Auth Functions
  const openLoginModal = (targetRole?: UserRole) => {
    setAuthTargetRole(targetRole || null);
    setIsAuthModalOpen(true);
  };

  const closeLoginModal = () => {
    setIsAuthModalOpen(false);
    setAuthTargetRole(null);
  };

  const getAuthenticatedSession = async (expectedUserId?: string) => {
    const { data: { session }, error } = await getSupabaseClient().auth.getSession();
    if (error) throw error;
    if (!session || (expectedUserId && session.user.id !== expectedUserId)) return null;
    return session;
  };

  const loadAccount = async (authUser: SupabaseAuthUser) => {
    const client = getSupabaseClient();
    if (!await getAuthenticatedSession(authUser.id)) {
      throw new Error('Your sign-in session is no longer active. Please sign in again.');
    }

    if (!authUser.email_confirmed_at) {
      await client.auth.signOut();
      throw new Error('Verify your email address before using Kora Market.');
    }

    const [profileResult, roleResult, shopResult, riderApplicationResult] = await Promise.all([
      client
        .from('profiles')
        .select('full_name, phone, avatar_path, terms_accepted_at')
        .eq('id', authUser.id)
        .maybeSingle(),
      client
        .from('user_roles')
        .select('role')
        .eq('user_id', authUser.id),
      client
        .from('shops')
        .select('id, name, status, is_verified, rejection_reason')
        .eq('created_by', authUser.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle(),
      client
        .from('rider_applications')
        .select('id, status, rejection_reason')
        .eq('user_id', authUser.id)
        .maybeSingle()
    ]);

    const accountDataError =
      profileResult.error || roleResult.error || shopResult.error || riderApplicationResult.error;
    if (accountDataError) {
      console.error('Unable to load account data from Supabase:', accountDataError);
      throw new Error('Unable to load your account. Please try again shortly.');
    }

    const profile = profileResult.data as {
      full_name: string | null;
      phone: string | null;
      avatar_path: string | null;
      terms_accepted_at: string | null;
    } | null;
    const roles = (roleResult.data || []) as { role: string }[];
    const shop = shopResult.data as {
      id: string;
      name: string;
      status: 'pending' | 'active' | 'suspended' | 'rejected';
      is_verified: boolean;
      rejection_reason: string | null;
    } | null;
    const riderApplication = riderApplicationResult.data as {
      id: string;
      status: 'pending' | 'approved' | 'rejected';
      rejection_reason: string | null;
    } | null;
    const hasRole = (role: string) => roles.some((entry) => entry.role === role);
    const accountRole = hasRole('admin')
      ? 'admin'
      : hasRole('rider')
        ? 'rider'
        : hasRole('seller') && shop?.status === 'active' && shop.is_verified
          ? 'seller'
          : hasRole('client')
            ? 'client'
            : null;

    if (!accountRole) {
      throw new Error('Your account has no active role. Please contact support.');
    }

    if (accountRole === 'rider') {
      const { error } = await client.auth.signOut();
      if (error) {
        throw new Error(`Approved riders must use the Kora Rider app. Sign-out failed: ${error.message}`);
      }
      throw new Error('Approved riders must sign in using the Kora Rider mobile app.');
    }
    const user: User = {
      id: authUser.id,
      name: profile?.full_name || authUser.user_metadata.full_name || authUser.email || 'Kora user',
      email: authUser.email || '',
      phone: profile?.phone || '',
      role: accountRole,
      avatar: profile?.avatar_path || undefined,
      shopId: shop?.id,
      shopName: shop?.name,
      shopApplicationId: shop?.id,
      shopApplicationStatus: shop?.status
        ? ({
            pending: 'Pending',
            active: 'Active',
            suspended: 'Suspended',
            rejected: 'Rejected'
          } as const)[shop.status.toLowerCase() as 'pending' | 'active' | 'suspended' | 'rejected']
        : undefined,
      shopApplicationRejectionReason: shop?.rejection_reason || undefined,
      termsAcceptedAt: profile?.terms_accepted_at || undefined,
      riderApplicationId: riderApplication?.id,
      riderApplicationStatus: riderApplication?.status
        ? ({
            pending: 'Pending',
            approved: 'Approved',
            rejected: 'Rejected'
          } as const)[riderApplication.status]
        : undefined,
      riderApplicationRejectionReason: riderApplication?.rejection_reason || undefined
    };

    return {
      user,
      profileCompletionRequired: !user.phone || !user.termsAcceptedAt
    };
  };

  const refreshAccount = async (authUser: SupabaseAuthUser) => {
    const account = await loadAccount(authUser);
    setCurrentUser(account.user);
    setProfileCompletionRequired(account.profileCompletionRequired);

    if (account.user.role === 'seller') {
      setCurrentPageRaw('seller');
    } else if (account.user.role === 'admin') {
      setCurrentPageRaw('admin');
    } else if (currentPage === 'seller' || currentPage === 'admin') {
      setCurrentPageRaw('home');
    }
    setIsAuthModalOpen(false);

    try {
      await loadMarketplaceCatalog(account.user);
      await loadOrders(account.user);
    } catch (error) {
      setBackendStatus('error');
      console.error('Marketplace data could not be loaded after sign-in:', error);
      showToast('You are signed in, but marketplace data is temporarily unavailable. Please try again shortly.', 'error');
    }

    if (account.user.role === 'admin') {
      try {
        await loadRiderApplications();
      } catch (error) {
        console.error('Admin applications could not be loaded:', error);
        showToast('The admin dashboard opened, but some requests could not be loaded. Please try again.', 'error');
      }
    }
    return account;
  };

  const signInWithEmail = async (email: string, password: string) => {
    const { data, error } = await getSupabaseClient().auth.signInWithPassword({
      email: email.trim(),
      password
    });
    if (error) throw error;
    if (!data.user) throw new Error('Sign-in did not return an account.');

    const account = await refreshAccount(data.user);
    showToast(`Welcome back, ${account.user.name}!`);
    if (account.profileCompletionRequired) {
      showToast('Add your phone number and accept the terms to continue.', 'info');
    }
    if (account.user.shopApplicationStatus === 'Pending') {
      showToast('Your shop application is pending review. You can check its status here.', 'info');
    }
  };

  const registerClient = async (
    name: string,
    email: string,
    phone: string,
    password: string
  ) => {
    const client = getSupabaseClient();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    // Check email & phone uniqueness before creating an auth account
    const { data: availability, error: availabilityError } = await client.rpc(
      'check_account_availability',
      {
        p_email: cleanEmail,
        p_phone: cleanPhone,
      }
    );

    if (!availabilityError && availability) {
      if (availability.email_available === false) {
        throw new Error('An account with this email already exists. Please sign in instead.');
      }
      if (availability.phone_available === false) {
        throw new Error('This phone number is already registered to another account.');
      }
    }

    const { data, error } = await client.auth.signUp({
      email: cleanEmail,
      password,
      options: {
        data: {
          full_name: name.trim(),
          phone: cleanPhone
        },
        emailRedirectTo: `${window.location.origin}/`
      }
    });
    if (error) throw error;

    // Supabase returns an empty identities array when the email is already registered
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      throw new Error('An account with this email already exists. Please sign in instead.');
    }

    if (data.session && data.user) {
      // Ensure phone and terms are saved in profiles immediately
      await client
        .from('profiles')
        .update({
          full_name: name.trim(),
          phone: cleanPhone,
          email: cleanEmail,
          terms_accepted_at: new Date().toISOString(),
        })
        .eq('id', data.user.id);

      const account = await refreshAccount(data.user);
      closeLoginModal();
      showToast(`Welcome to Kora Market, ${account.user.name}!`);
      return true;
    }

    showToast('Check your email to verify your account before signing in.', 'info');
    return false;
  };

  const signInWithGoogle = async () => {
    const { error } = await getSupabaseClient().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/` }
    });
    if (error) throw error;
  };

  const completeRequiredProfile = async (phone: string, acceptTerms: boolean) => {
    const { error } = await getSupabaseClient().rpc('complete_required_profile', {
      p_phone: phone.trim(),
      p_accept_terms: acceptTerms
    });
    if (error) throw error;

    const { data, error: userError } = await getSupabaseClient().auth.getUser();
    if (userError) throw userError;
    if (!data.user) throw new Error('Your authenticated account could not be loaded.');

    const account = await refreshAccount(data.user);
    setProfileCompletionRequired(account.profileCompletionRequired);
    showToast('Your account profile is complete.');
  };

  const logoutUser = async () => {
    const { error } = await getSupabaseClient().auth.signOut();
    if (error) {
      showToast(`Unable to sign out: ${error.message}`, 'error');
      return;
    }
    setCurrentUser(null);
    setProfileCompletionRequired(false);
    setOrders([]);
    setRiderApplications([]);
    setNotifications([]);
    setCurrentPageRaw('home');
    showToast('Signed out successfully', 'info');
  };

  const openShopApplicationModal = () => {
    setIsShopApplicationModalOpen(true);
  };

  const closeShopApplicationModal = () => setIsShopApplicationModalOpen(false);

  const submitShopApplication = async (input: ShopApplicationInput) => {
    if (!currentUser) throw new Error('Sign in before submitting a shop application.');
    if (currentUser.shopApplicationId) {
      throw new Error('A shop application already exists for this account. Contact support if you need to update it.');
    }

    const client = getSupabaseClient();
    const uploadedPaths: string[] = [];
    const documents = [];
    const allowedTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

    for (const document of input.documents) {
      if (!allowedTypes.has(document.file.type)) {
        throw new Error(`${document.type}: upload a PDF, JPG, PNG, or WebP file.`);
      }
      if (document.file.size > 10 * 1024 * 1024) {
        throw new Error(`${document.type}: each file must be 10 MB or smaller.`);
      }

      const extension = document.file.type === 'application/pdf'
        ? 'pdf'
        : document.file.type.split('/')[1].replace('jpeg', 'jpg');
      const storagePath = `${currentUser.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage
        .from('shop-documents')
        .upload(storagePath, document.file, { upsert: false, contentType: document.file.type });
      if (error) {
        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await client.storage
            .from('shop-documents')
            .remove(uploadedPaths);
          if (cleanupError) {
            throw new Error(`${error.message} Previous uploads could not be cleaned up: ${cleanupError.message}`);
          }
        }
        throw error;
      }

      uploadedPaths.push(storagePath);
      documents.push({ document_type: document.type, storage_path: storagePath });
    }

    const { data, error } = await client.rpc('submit_shop_application', {
      p_slug: input.slug.trim().toLowerCase(),
      p_name: input.name.trim(),
      p_category: input.category.trim(),
      p_phone: input.phone.trim(),
      p_email: input.email.trim(),
      p_tagline: input.tagline.trim(),
      p_province: input.province.trim(),
      p_district: input.district.trim(),
      p_sector: input.sector.trim(),
      p_cell: input.cell.trim(),
      p_street: input.street.trim(),
      p_landmark: input.landmark.trim(),
      p_momo_merchant_code: input.momoMerchantCode.trim(),
      p_momo_account_name: input.momoAccountName.trim(),
      p_documents: documents
    });

    if (error) {
      const { error: cleanupError } = await client.storage.from('shop-documents').remove(uploadedPaths);
      if (cleanupError) {
        throw new Error(`${error.message} Uploaded documents could not be cleaned up: ${cleanupError.message}`);
      }
      throw error;
    }

    const applicationId = data as string;
    setCurrentUser((user) => user
      ? { ...user, shopApplicationId: applicationId, shopApplicationStatus: 'Pending' }
      : user);
    setIsShopApplicationModalOpen(false);
    showToast('Shop application submitted successfully. It is now pending admin review.', 'success');

    // The application is already saved. Refresh account details in the background so a
    // session refresh failure cannot leave the completed form open or invite a duplicate.
    const { data: authData, error: authError } = await client.auth.getUser();
    if (authError || !authData.user) {
      showToast('Your application was submitted. Sign in again to see its latest status.', 'info');
      return;
    }
    try {
      const account = await refreshAccount(authData.user);
      setCurrentUser({ ...account.user, shopApplicationId: applicationId, shopApplicationStatus: 'Pending' });
    } catch (error) {
      showToast(
        `Your application was submitted, but account details could not be refreshed: ${error instanceof Error ? error.message : 'Please sign in again.'}`,
        'info'
      );
    }
  };

  const getShopApplicationDocuments = useCallback(async (shopId: string) => {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('shop_documents')
      .select('id, document_type, storage_path, review_status, created_at')
      .eq('shop_id', shopId)
      .order('created_at', { ascending: true });
    if (error) throw error;

    const rows = (data || []) as {
      id: string;
      document_type: string;
      storage_path: string;
      review_status: 'pending' | 'verified' | 'rejected';
      created_at: string;
    }[];
    if (rows.length === 0) return [];

    const { data: signedDocuments, error: signedError } = await client.storage
      .from('shop-documents')
      .createSignedUrls(rows.map((document) => document.storage_path), 60);
    if (signedError) throw signedError;

    return rows.map((document, index) => ({
      id: document.id,
      title: document.document_type.replaceAll('_', ' '),
      type: document.document_type as NonNullable<Shop['documents']>[number]['type'],
      fileUrl: signedDocuments[index]?.signedUrl || '',
      verified: document.review_status === 'verified',
      submittedAt: document.created_at
    }));
  }, []);

  const loadRiderApplications = async () => {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('rider_applications')
      .select('id, user_id, full_name, phone, motorcycle_plate, national_id_number, status, rejection_reason, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;

    const rows = (data || []) as {
      id: string;
      user_id: string;
      full_name: string;
      phone: string;
      motorcycle_plate: string;
      national_id_number: string;
      status: 'pending' | 'approved' | 'rejected';
      rejection_reason: string | null;
      created_at: string;
    }[];
    if (rows.length === 0) {
      setRiderApplications([]);
      return;
    }

    const { data: documentRows, error: documentError } = await client
      .from('rider_application_documents')
      .select('application_id, document_type, storage_path')
      .in('application_id', rows.map((row) => row.id));
    if (documentError) throw documentError;

    const documents = (documentRows || []) as {
      application_id: string;
      document_type: RiderApplication['documents'][number]['type'];
      storage_path: string;
    }[];
    setRiderApplications(rows.map((row) => ({
      id: row.id,
      userId: row.user_id,
      name: row.full_name,
      phone: row.phone,
      motorcyclePlate: row.motorcycle_plate,
      nationalIdNumber: row.national_id_number,
      status: ({
        pending: 'Pending',
        approved: 'Approved',
        rejected: 'Rejected'
      } as const)[row.status],
      rejectionReason: row.rejection_reason || undefined,
      createdAt: row.created_at,
      documents: documents
        .filter((document) => document.application_id === row.id)
        .map((document) => ({ type: document.document_type, storagePath: document.storage_path }))
    })));
  };

  const loadMarketplaceCatalog = async (viewer: User | null = currentUser) => {
    const client = getSupabaseClient();
    if ((viewer?.role === 'seller' || viewer?.role === 'admin') && !await getAuthenticatedSession(viewer.id)) {
      throw new Error('Your sign-in session is no longer active. Please sign in again.');
    }

    const [shopResult, productResult, costResult, payoutResult] = await Promise.all([
      client
        .from('shops')
        .select('id, name, slug, tagline, description, category, phone, email, image_path, banner_path, province, district, sector, cell, street, landmark, latitude, longitude, status, is_verified, rejection_reason, created_at, open_time, close_time, is_open')
        .order('created_at', { ascending: false }),
      client
        .from('products')
        .select('id, shop_id, name, category, description, unit, price_rwf, stock_quantity, image_path, status, discount_percent')
        .order('created_at', { ascending: false }),
      viewer?.role === 'seller' || viewer?.role === 'admin'
        ? client.from('product_costs').select('product_id, purchase_price_rwf')
        : Promise.resolve({ data: [], error: null }),
      viewer?.role === 'seller' || viewer?.role === 'admin'
        ? client.from('shop_payout_accounts').select('shop_id, merchant_code, account_name, phone')
        : Promise.resolve({ data: [], error: null })
    ]);

    if (shopResult.error) throw shopResult.error;
    if (productResult.error) throw productResult.error;
    if (costResult.error) throw costResult.error;
    if (payoutResult.error) throw payoutResult.error;

    const rows = (shopResult.data || []) as {
      id: string;
      name: string;
      slug: string;
      tagline: string | null;
      description: string | null;
      category: string;
      phone: string | null;
      email: string | null;
      image_path: string | null;
      banner_path: string | null;
      province: string | null;
      district: string | null;
      sector: string | null;
      cell: string | null;
      street: string | null;
      landmark: string | null;
      latitude: number | null;
      longitude: number | null;
      status: 'pending' | 'active' | 'suspended' | 'rejected';
      is_verified: boolean;
      rejection_reason: string | null;
      created_at: string;
      open_time: string | null;
      close_time: string | null;
      is_open: boolean;
    }[];
    const payoutByShop = new Map(
      ((payoutResult.data || []) as {
        shop_id: string;
        merchant_code: string;
        account_name: string;
        phone: string | null;
      }[]).map((payout) => [payout.shop_id, payout])
    );
    const imageUrl = (bucket: string, path: string | null) => {
      if (!path) return '';
      if (/^(https?:|data:)/i.test(path)) return path;
      return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    };
    const shopsById = new Map<string, Shop>();
    const loadedShops: Shop[] = rows.map((row) => {
      const location = [row.sector, row.district, row.province].filter(Boolean).join(', ');
      const shop: Shop = {
        id: row.id,
        name: row.name,
        tagline: row.tagline || undefined,
        letter: row.name.charAt(0).toUpperCase(),
        image: imageUrl('shop-media', row.image_path),
        bannerImage: imageUrl('shop-media', row.banner_path) || undefined,
        imagePath: row.image_path || undefined,
        bannerImagePath: row.banner_path || undefined,
        gradient: 'from-[#00A896] to-[#028090]',
        location: location || row.landmark || row.street || row.district || 'Rwanda',
        district: row.district || '',
        category: row.category,
        rating: 0,
        reviewsCount: 0,
        openHours: row.open_time && row.close_time ? `${row.open_time} - ${row.close_time}` : 'Hours not set',
        openTime: row.open_time || undefined,
        closeTime: row.close_time || undefined,
        isOpen: row.is_open,
        momoCode: payoutByShop.get(row.id)?.merchant_code,
        momoName: payoutByShop.get(row.id)?.account_name,
        momoPhone: payoutByShop.get(row.id)?.phone || undefined,
        status: ({
          pending: 'Pending',
          active: 'Active',
          suspended: 'Suspended',
          rejected: 'Rejected'
        } as const)[row.status],
        productsCount: 0,
        phone: row.phone || '',
        email: row.email || undefined,
        isVerified: row.is_verified,
        rejectionReason: row.rejection_reason || undefined,
        appliedAt: row.created_at,
        locationDetails: {
          province: row.province || '',
          district: row.district || '',
          sector: row.sector || '',
          cell: row.cell || '',
          street: row.street || '',
          landmark: row.landmark || '',
          gpsCoordinates: row.latitude !== null && row.longitude !== null
            ? `${row.latitude}, ${row.longitude}`
            : undefined
        }
      };
      shopsById.set(row.id, shop);
      return shop;
    });

    const productRows = (productResult.data || []) as {
      id: string;
      shop_id: string;
      name: string;
      category: string;
      description: string | null;
      unit: string;
      price_rwf: number;
      stock_quantity: number;
      image_path: string | null;
      status: 'enabled' | 'disabled';
      discount_percent: number | null;
    }[];
    const productCosts = new Map(
      ((costResult.data || []) as { product_id: string; purchase_price_rwf: number }[])
        .map((cost) => [cost.product_id, Number(cost.purchase_price_rwf)])
    );
    const loadedProducts: Product[] = productRows.flatMap((row) => {
      const shop = shopsById.get(row.shop_id);
      if (!shop) return [];
      shop.productsCount += 1;
      return [{
        id: row.id,
        name: row.name,
        category: row.category as Product['category'],
        description: row.description || undefined,
        purchasePrice: productCosts.get(row.id),
        unit: row.unit,
        price: Number(row.price_rwf),
        stock: row.stock_quantity,
        shopId: row.shop_id,
        shopName: shop.name,
        image: imageUrl('product-media', row.image_path),
        status: row.status === 'enabled' ? 'Enabled' : 'Disabled',
        discount: row.discount_percent === null ? undefined : `${row.discount_percent}%`
      }];
    });

    setShops(loadedShops);
    setProducts(loadedProducts);
    setSelectedShopId((current) => current || (loadedShops[0]?.id ?? ''));
    setBackendStatus('ready');
  };

  const refreshMarketplaceData = async () => {
    await loadMarketplaceCatalog(currentUser);
    if (currentUser?.role === 'admin') await loadRiderApplications();
  };

  const loadOrders = useCallback(async (viewer: User | null = currentUser) => {
    if (!supabase || !viewer) {
      setOrders([]);
      return;
    }

    try {
      const client = getSupabaseClient();
      if (!await getAuthenticatedSession(viewer.id)) {
        setOrders([]);
        return;
      }

      let query = client
        .from('orders')
        .select(`
          id,
          order_number,
          customer_id,
          shop_id,
          rider_id,
          customer_name,
          customer_phone,
          delivery_address,
          delivery_latitude,
          delivery_longitude,
          items_subtotal_rwf,
          delivery_fee_rwf,
          total_price_rwf,
          status,
          payment_status,
          payment_method,
          payment_reference,
          payment_proof_path,
          notes,
          rider_rating,
          rider_review,
          completed_by_customer,
          created_at,
          order_items (
            id,
            product_id,
            product_name,
            unit_price_rwf,
            quantity,
            subtotal_rwf
          )
        `)
        .order('created_at', { ascending: false });

      if (viewer.role === 'client') {
        query = query.eq('customer_id', viewer.id);
      } else if (viewer.role === 'seller' && viewer.shopId) {
        query = query.eq('shop_id', viewer.shopId);
      }

      const { data, error } = await query;
      if (error) {
        console.warn('Orders query returned:', error.message);
        return;
      }

      const statusMap: Record<string, OrderStatus> = {
        received: 'Received',
        accepted: 'Accepted',
        preparing: 'Preparing',
        rider_assigned: 'Rider assigned',
        picked_up: 'Picked up',
        delivered: 'Delivered',
        cancelled: 'Cancelled'
      };

      const paymentStatusMap: Record<string, Order['paymentStatus']> = {
        not_paid: 'Not paid',
        pending_verification: 'Pending verification',
        paid: 'Paid',
        refunded: 'Refunded'
      };

      const mappedOrders: Order[] = (data || []).map((row: any) => {
        const matchingShop = shops.find((s) => s.id === row.shop_id);
        const items = (row.order_items || []).map((itemRow: any) => ({
          product: {
            id: itemRow.product_id || itemRow.id,
            shopId: row.shop_id,
            shopName: matchingShop?.name || 'Shop',
            name: itemRow.product_name,
            category: 'Item',
            price: Number(itemRow.unit_price_rwf),
            image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
            rating: 5,
            reviewsCount: 1,
            unit: '1 unit',
            inStock: true
          },
          quantity: Number(itemRow.quantity),
          price: Number(itemRow.unit_price_rwf)
        }));

        let proofUrl = undefined;
        if (row.payment_proof_path) {
          proofUrl = client.storage.from('order-payment-proofs').getPublicUrl(row.payment_proof_path).data.publicUrl;
        }

        return {
          id: row.id,
          orderNumber: row.order_number,
          shopId: row.shop_id,
          shopName: matchingShop?.name || 'Kora Shop',
          customerName: row.customer_name,
          customerPhone: row.customer_phone,
          deliveryAddress: row.delivery_address,
          items,
          itemsSubtotal: Number(row.items_subtotal_rwf),
          deliveryFee: Number(row.delivery_fee_rwf),
          totalPrice: Number(row.total_price_rwf),
          placedTime: new Date(row.created_at).toLocaleString('en-GB', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit'
          }),
          status: statusMap[row.status] || 'Received',
          paymentStatus: paymentStatusMap[row.payment_status] || 'Not paid',
          paymentProofUrl: proofUrl,
          completedByCustomer: row.completed_by_customer,
          riderRating: row.rider_rating,
          riderReview: row.rider_review
        };
      });

      setOrders(mappedOrders);
    } catch (err) {
      console.warn('Could not load orders:', err);
    }
  }, [shops, currentUser]);

  const openRiderApplicationModal = () => {
    setIsRiderApplicationModalOpen(true);
  };

  const closeRiderApplicationModal = () => setIsRiderApplicationModalOpen(false);

  const submitRiderApplication = async (input: RiderApplicationInput) => {
    if (!currentUser) throw new Error('Sign in before submitting a rider application.');
    if (currentUser.riderApplicationId) {
      throw new Error('A rider application already exists for this account.');
    }

    const client = getSupabaseClient();
    const uploadedPaths: string[] = [];
    const allowedTypes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
    const documents: { document_type: string; storage_path: string }[] = [];

    for (const document of input.documents) {
      if (!allowedTypes.has(document.file.type)) {
        throw new Error(`${document.type}: upload a PDF, JPG, PNG, or WebP file.`);
      }
      if (document.file.size > 10 * 1024 * 1024) {
        throw new Error(`${document.type}: each file must be 10 MB or smaller.`);
      }

      const extension = document.file.type === 'application/pdf'
        ? 'pdf'
        : document.file.type.split('/')[1].replace('jpeg', 'jpg');
      const storagePath = `${currentUser.id}/${crypto.randomUUID()}.${extension}`;
      const { error } = await client.storage
        .from('rider-documents')
        .upload(storagePath, document.file, { upsert: false, contentType: document.file.type });
      if (error) {
        if (uploadedPaths.length > 0) {
          const { error: cleanupError } = await client.storage
            .from('rider-documents')
            .remove(uploadedPaths);
          if (cleanupError) {
            throw new Error(`${error.message} Previous uploads could not be cleaned up: ${cleanupError.message}`);
          }
        }
        throw error;
      }
      uploadedPaths.push(storagePath);
      documents.push({ document_type: document.type, storage_path: storagePath });
    }

    const { data, error } = await client.rpc('submit_rider_application', {
      p_motorcycle_plate: input.motorcyclePlate.trim(),
      p_national_id_number: input.nationalIdNumber.trim(),
      p_documents: documents
    });
    if (error) {
      const { error: cleanupError } = await client.storage.from('rider-documents').remove(uploadedPaths);
      if (cleanupError) {
        throw new Error(`${error.message} Uploaded documents could not be cleaned up: ${cleanupError.message}`);
      }
      throw error;
    }

    const refreshed = await client.auth.getUser();
    if (refreshed.error) throw refreshed.error;
    if (!refreshed.data.user) throw new Error('Rider application was submitted, but the account could not be refreshed.');
    const account = await loadAccount(refreshed.data.user);
    setCurrentUser({
      ...account.user,
      riderApplicationId: data as string,
      riderApplicationStatus: 'Pending',
      riderApplicationRejectionReason: undefined
    });
    setIsRiderApplicationModalOpen(false);
    showToast('Rider application submitted. We will notify you after admin review.');
  };

  const reviewRiderApplication = async (applicationId: string, approve: boolean, reason?: string) => {
    const { error } = await getSupabaseClient().rpc('review_rider_application', {
      p_application_id: applicationId,
      p_approve: approve,
      p_rejection_reason: reason || null
    });
    if (error) throw error;
    await loadRiderApplications();
    showToast(approve ? 'Rider approved. They can now sign in through the mobile app.' : 'Rider application rejected.', approve ? 'success' : 'info');
  };

  const openRiderApplicationDocument = async (storagePath: string) => {
    const { data, error } = await getSupabaseClient()
      .storage
      .from('rider-documents')
      .createSignedUrl(storagePath, 60);
    if (error) throw error;
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const loadRiderWithdrawals = async () => {
    const client = getSupabaseClient();
    const { data, error } = await client
      .from('rider_withdrawal_requests')
      .select('id,rider_id,amount_rwf,status,transaction_reference,requested_at,reviewed_at')
      .order('requested_at', { ascending: false });
    if (error) throw error;
    const requests = (data || []) as {
      id: string; rider_id: string; amount_rwf: number; status: 'pending' | 'approved' | 'rejected';
      transaction_reference: string | null; requested_at: string; reviewed_at: string | null;
    }[];
    const userIds = [...new Set(requests.map((request) => request.rider_id))];
    const { data: profiles, error: profileError } = userIds.length
      ? await client.from('rider_applications').select('user_id,full_name,phone').in('user_id', userIds)
      : { data: [], error: null };
    if (profileError) throw profileError;
    setRiderWithdrawals(requests.map((request) => {
      const profile = (profiles || []).find((item) => item.user_id === request.rider_id);
      return {
        id: request.id,
        riderId: request.rider_id,
        riderName: profile?.full_name || 'Rider',
        riderPhone: profile?.phone || '',
        amount: Number(request.amount_rwf),
        momoNumber: profile?.phone || '',
        requestedAt: new Date(request.requested_at).toLocaleString(),
        status: request.status === 'pending' ? 'Pending' : request.status === 'approved' ? 'Approved' : 'Rejected',
        transactionRef: request.transaction_reference || undefined,
        processedAt: request.reviewed_at ? new Date(request.reviewed_at).toLocaleString() : undefined
      };
    }));
  };

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    void getSupabaseClient()
      .from('rider_dispatch_settings')
      .select('delivery_base_fee_rwf')
      .eq('singleton', true)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!error && data) {
          setDeliveryRules((rules) => ({ ...rules, deliveryBaseFee: Number(data.delivery_base_fee_rwf) }));
        }
      });

    void loadMarketplaceCatalog().catch((error: unknown) => {
      setBackendStatus('error');
      console.error('Unable to load marketplace data:', error);
      showToast('Marketplace data is temporarily unavailable. Please try again shortly.', 'error');
    });

    let active = true;
    const handleSession = async (authUser: SupabaseAuthUser | null) => {
      if (!authUser) {
        if (active) {
          setCurrentUser(null);
          setProfileCompletionRequired(false);
          setOrders([]);
          setRiderApplications([]);
          setNotifications([]);
          setAuthLoading(false);
        }
        return;
      }

      try {
        const account = await loadAccount(authUser);
        if (!active) return;
        setCurrentUser(account.user);
        setProfileCompletionRequired(account.profileCompletionRequired);
        setIsAuthModalOpen(false);
        if (account.user.role === 'seller') setCurrentPageRaw('seller');
        if (account.user.role === 'admin') setCurrentPageRaw('admin');
        setAuthLoading(false);
        try {
          await loadMarketplaceCatalog(account.user);
          await loadOrders(account.user);
          if (account.user.role === 'admin') {
            await loadRiderApplications();
            await loadRiderWithdrawals();
          }
        } catch (error) {
          if (!active) return;
          setBackendStatus('error');
          console.error('Signed-in marketplace data could not be loaded:', error);
          showToast('You are signed in, but some marketplace data is unavailable. Please try again shortly.', 'error');
        }
      } catch (error) {
        if (!active) return;
        setAuthLoading(false);
        setBackendStatus('error');
        console.error('Unable to load the signed-in account:', error);
        const safeAccountMessages = [
          'Verify your email address before using Kora Market.',
          'Your account has no active role. Please contact support.',
          'Approved riders must sign in using the Kora Rider mobile app.',
          'Your sign-in session is no longer active. Please sign in again.'
        ];
        showToast(
          error instanceof Error && safeAccountMessages.includes(error.message)
            ? error.message
            : 'Unable to load your account. Please try again shortly.',
          'error'
        );
      }
    };

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      queueMicrotask(() => {
        void handleSession(session?.user || null);
      });
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        if (active) {
          setAuthLoading(false);
          showToast(`Unable to restore your session: ${error.message}`, 'error');
        }
        return;
      }
      return handleSession(data.session?.user || null);
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Navigation Guard
  const setCurrentPage = (page: ActivePage) => {
    if (page === 'seller' && currentUser?.role !== 'seller') {
      openLoginModal('seller');
      showToast('Please sign in to your Shop Owner account', 'info');
      return;
    }
    if (page === 'admin' && currentUser?.role !== 'admin') {
      openLoginModal('admin');
      showToast('Super Admin access requires Admin login', 'info');
      return;
    }
    setCurrentPageRaw(page);
  };

  const navigateToShop = (shopId: string) => {
    setSelectedShopId(shopId);
    setCurrentPage('shop-detail');
  };

  // Notifications
  const markNotificationRead = (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    showToast('All notifications marked as read', 'info');
  };

  // Cart operations
  const addToCart = (product: Product, quantity = 1) => {
    if (cart.length > 0 && cart.some((item) => item.product.shopId !== product.shopId)) {
      showToast('An order can only contain items from one shop. Complete or clear your current cart before shopping at another shop.', 'info');
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { product, quantity, price: product.price }];
    });
    showToast(`Added ${product.name} to cart`);
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Item removed from cart', 'info');
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) =>
        item.product.id === productId ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setCart([]);
  };

  const cartTotalCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const cartDeliveryFee = cart.length > 0 ? deliveryRules.deliveryBaseFee : 0;
  const cartGrandTotal = cartSubtotal + cartDeliveryFee;

  // Checkout function
  const checkoutCart = async (customerName: string, phone: string, address: string, notes?: string, gpsCoords?: { lat: number; lng: number }): Promise<Order | null> => {
    if (!currentUser) {
      openLoginModal();
      showToast('Please sign in or create an account to place an order.', 'info');
      return null;
    }

    if (cart.length === 0) {
      showToast('Your cart is empty', 'error');
      return null;
    }

    if (cart.some((item) => item.product.shopId !== cart[0]?.product.shopId)) {
      showToast('Your cart has items from more than one shop. Place separate orders for each shop.', 'error');
      return null;
    }

    if (!supabase) {
      showToast('Orders are unavailable because the marketplace database is not connected.', 'error');
      return null;
    }

    const shopId = cart[0]?.product.shopId;
    if (!shopId) {
      showToast('Cart items are missing shop information', 'error');
      return null;
    }

    if (supabase) {
      try {
        const client = getSupabaseClient();
        const itemsPayload = cart.map((item) => ({
          product_id: item.product.id,
          quantity: item.quantity
        }));

        const { error } = await client.rpc('create_marketplace_order', {
          p_shop_id: shopId,
          p_customer_name: customerName.trim(),
          p_customer_phone: phone.trim(),
          p_delivery_address: address.trim(),
          p_delivery_latitude: gpsCoords?.lat ?? null,
          p_delivery_longitude: gpsCoords?.lng ?? null,
          p_delivery_fee_rwf: cartDeliveryFee,
          p_items: itemsPayload,
          p_notes: notes?.trim() || null
        });

        if (error) {
          showToast(error.message || 'Unable to place order.', 'error');
          throw error;
        }

        await loadOrders(currentUser);
        clearCart();
        setIsCartOpen(false);
        setCurrentPage('orders');
        showToast('Your order has been placed successfully!', 'success');
        return null;
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Order submission failed', 'error');
        throw err;
      }
    }

    return null;
  };

  const submitPaymentProof = async (
    orderId: string,
    proofName: string,
    transactionRef = 'MOMO-PROOF',
    amountRwf = 0
  ) => {
    if (supabase) {
      try {
        const client = getSupabaseClient();
        const targetOrder = orders.find((o) => o.id === orderId);
        const { error } = await client.rpc('submit_order_payment_proof', {
          p_order_id: orderId,
          p_transaction_reference: transactionRef,
          p_storage_path: proofName,
          p_amount_rwf: amountRwf || targetOrder?.totalPrice || 0,
        });

        if (error) {
          showToast(`Payment proof failed: ${error.message}`, 'error');
          return;
        }
        await loadOrders(currentUser);
      } catch (err) {
        console.warn('Payment proof RPC error:', err);
      }
    }

    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? {
              ...ord,
              paymentStatus: 'Pending verification',
              paymentProofUrl: proofName
            }
          : ord
      )
    );
    setUploadPaymentProofModalOrder(null);
    showToast('Payment proof uploaded! Awaiting merchant verification.');
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (supabase) {
      const reverseStatusMap: Record<OrderStatus, string> = {
        'Received': 'received',
        'Accepted': 'accepted',
        'Preparing': 'preparing',
        'Rider assigned': 'rider_assigned',
        'Picked up': 'picked_up',
        'Delivered': 'delivered',
        'Cancelled': 'cancelled'
      };

      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from('orders')
          .update({ status: reverseStatusMap[status] })
          .eq('id', orderId);

        if (error) {
          showToast(`Could not update order: ${error.message}`, 'error');
          return;
        }
      } catch (err) {
        showToast(`Could not update order: ${err instanceof Error ? err.message : 'Database request failed.'}`, 'error');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
    );
    showToast(`Order status updated to "${status}"`);
  };

  const markOrderPaid = async (orderId: string) => {
    if (supabase) {
      try {
        const client = getSupabaseClient();
        // Check if there is a pending payment proof record to approve via RPC
        const { data: proofs } = await client
          .from('order_payment_proofs')
          .select('id')
          .eq('order_id', orderId)
          .eq('review_status', 'pending')
          .order('created_at', { ascending: false })
          .limit(1);

        if (proofs && proofs.length > 0) {
          const { error: rpcError } = await client.rpc('review_order_payment_proof', {
            p_proof_id: proofs[0].id,
            p_approve: true,
          });
          if (rpcError) {
            showToast(`Could not verify payment proof: ${rpcError.message}`, 'error');
            return;
          }
          await loadOrders(currentUser);
          showToast('Payment proof verified & order marked as paid!');
          return;
        }

        // Fallback when no proof row exists (manual confirmation)
        const { error } = await client
          .from('orders')
          .update({ payment_status: 'paid', status: 'preparing' })
          .eq('id', orderId);

        if (error) {
          showToast(`Could not mark order as paid: ${error.message}`, 'error');
          return;
        }
      } catch (err) {
        showToast(`Could not mark order as paid: ${err instanceof Error ? err.message : 'Database request failed.'}`, 'error');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, paymentStatus: 'Paid', status: ord.status === 'Received' ? 'Preparing' : ord.status }
          : ord
      )
    );
    showToast('Order verified & marked as paid!');
  };

  const rejectPaymentProof = async (orderId: string, reason = 'Invalid or unreadable payment proof') => {
    if (supabase) {
      try {
        const client = getSupabaseClient();
        const { data: proofs } = await client
          .from('order_payment_proofs')
          .select('id')
          .eq('order_id', orderId)
          .eq('review_status', 'pending')
          .order('created_at', { ascending: false })
          .limit(1);

        if (proofs && proofs.length > 0) {
          const { error: rpcError } = await client.rpc('review_order_payment_proof', {
            p_proof_id: proofs[0].id,
            p_approve: false,
            p_rejection_reason: reason,
          });
          if (rpcError) {
            showToast(`Could not reject payment proof: ${rpcError.message}`, 'error');
            return;
          }
          await loadOrders(currentUser);
          showToast('Payment proof rejected. Customer can re-upload.', 'info');
          return;
        }

        const { error } = await client
          .from('orders')
          .update({ payment_status: 'not_paid' })
          .eq('id', orderId);
        if (error) {
          showToast(`Could not reset payment status: ${error.message}`, 'error');
          return;
        }
      } catch (err) {
        showToast(`Could not reject payment proof: ${err instanceof Error ? err.message : 'Database request failed.'}`, 'error');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId ? { ...ord, paymentStatus: 'Not paid' } : ord
      )
    );
    showToast('Payment proof rejected.', 'info');
  };

  const cancelOrder = async (orderId: string) => {
    if (supabase) {
      try {
        const client = getSupabaseClient();
        const { error } = await client
          .from('orders')
          .update({ status: 'cancelled' })
          .eq('id', orderId);

        if (error) {
          showToast(`Could not cancel order: ${error.message}`, 'error');
          return;
        }
      } catch (err) {
        showToast(`Could not cancel order: ${err instanceof Error ? err.message : 'Database request failed.'}`, 'error');
        return;
      }
    }

    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, status: 'Cancelled' }
          : ord
      )
    );
    showToast('Order cancelled', 'info');
  };

  const refundOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, paymentStatus: 'Refunded', status: 'Cancelled' }
          : ord
      )
    );
    showToast('Client refunded via Mobile Money');
  };

  const completeOrderByCustomer = async (orderId: string, rating?: number, review?: string) => {
    const { error } = await getSupabaseClient().rpc('rate_completed_delivery', {
      p_order_id: orderId,
      p_rating: rating ?? 5,
      p_review: review || null
    });
    if (error) {
      showToast(`Unable to confirm delivery: ${error.message}`, 'error');
      throw error;
    }
    setOrders((previous) => previous.map((order) => order.id === orderId
      ? { ...order, status: 'Delivered', completedByCustomer: true, riderRating: rating ?? 5, riderReview: review }
      : order));
    showToast('Delivery confirmed. Thank you for shopping with us.', 'success');
  };

  const rateRider = async (orderId: string, rating: number, review?: string) => {
    const { error } = await getSupabaseClient().rpc('rate_completed_delivery', {
      p_order_id: orderId,
      p_rating: rating,
      p_review: review || null
    });
    if (error) {
      showToast(`Unable to save rider rating: ${error.message}`, 'error');
      throw error;
    }
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          return { ...ord, riderRating: rating, riderReview: review };
        }
        return ord;
      })
    );

    showToast(`Thank you for rating your rider ${rating} stars!`);
  };

  const updateUserProfile = (updates: Partial<User>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : null));
    showToast('Customer profile & delivery settings saved!');
  };

  const requireManagedProduct = (productId: string) => {
    const product = products.find((entry) => entry.id === productId);
    if (!product) throw new Error('Product is no longer available. Refresh and try again.');
    if (
      currentUser?.role !== 'admin' &&
      (currentUser?.role !== 'seller' || currentUser.shopId !== product.shopId)
    ) {
      throw new Error('You are not allowed to manage this product.');
    }
    return product;
  };

  const prepareProductImage = async (shopId: string, image: string | undefined) => {
    const value = image?.trim();
    if (!value) return { imagePath: null, uploadedPath: null };
    if (!value.startsWith('data:')) {
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(value);
      } catch {
        throw new Error('Product image must be an uploaded image or a valid HTTP(S) URL.');
      }
      if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
        throw new Error('Product image URL must use HTTP or HTTPS.');
      }
      return { imagePath: value, uploadedPath: null };
    }

    let imageBlob = blobFromDataUrl(value);
    const extensionByType: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp'
    };
    imageBlob = await optimizeUploadImage(imageBlob);
    const extension = extensionByType[imageBlob.type];
    if (!extension) throw new Error('Product images must be JPG, PNG, or WebP.');
    if (imageBlob.size > 5 * 1024 * 1024) throw new Error('Product images must be 5 MB or smaller.');

    const uploadedPath = `${shopId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await getSupabaseClient()
      .storage
      .from('product-media')
      .upload(uploadedPath, imageBlob, { upsert: false, contentType: imageBlob.type });
    if (error) throw error;
    return { imagePath: uploadedPath, uploadedPath };
  };

  const normalizeProductDiscount = (discount: string | undefined) => {
    if (!discount?.trim()) return null;
    const value = discount.trim().replace(/%$/, '');
    if (!/^(?:\d+(?:\.\d+)?|\.\d+)$/.test(value)) {
      throw new Error('Discount must be a percentage from 0 to 100 (for example, 15).');
    }
    const percentage = Number(value);
    if (!Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
      throw new Error('Discount must be between 0 and 100 percent.');
    }
    return percentage;
  };

  const persistProduct = async (
    shopId: string,
    productData: Partial<Product>,
    productId?: string
  ) => {
    const name = productData.name?.trim();
    const unit = productData.unit?.trim();
    const price = productData.price;
    const purchasePrice = productData.purchasePrice;
    const stock = productData.stock;
    if (!name) throw new Error('Product name is required.');
    if (!productData.category) throw new Error('Product category is required.');
    if (!unit) throw new Error('Product unit is required.');
    if (!Number.isSafeInteger(price) || Number(price) < 0) {
      throw new Error('Selling price must be a whole number greater than or equal to zero.');
    }
    if (!Number.isSafeInteger(purchasePrice) || Number(purchasePrice) < 0) {
      throw new Error('Purchase price must be a whole number greater than or equal to zero.');
    }
    if (!Number.isSafeInteger(stock) || Number(stock) < 0) {
      throw new Error('Stock must be a whole number greater than or equal to zero.');
    }
    if (!currentUser || !await getAuthenticatedSession(currentUser.id)) {
      throw new Error('Your sign-in session is no longer active. Please sign in again.');
    }

    const discount = normalizeProductDiscount(productData.discount);
    const image = await prepareProductImage(shopId, productData.image);
    const client = getSupabaseClient();
    const args = {
      p_shop_id: shopId,
      p_name: name,
      p_category: productData.category,
      p_description: productData.description?.trim() || null,
      p_unit: unit,
      p_price_rwf: price,
      p_purchase_price_rwf: purchasePrice,
      p_stock_quantity: stock,
      p_image_path: image.imagePath,
      p_discount_percent: discount
    };
    const mutation = productId
      ? await client.rpc('update_shop_product', { p_product_id: productId, ...args })
      : await client.rpc('create_shop_product', args);
    if (mutation.error) {
      if (image.uploadedPath) {
        const { error: cleanupError } = await client.storage
          .from('product-media')
          .remove([image.uploadedPath]);
        if (cleanupError) {
          throw new Error(`${mutation.error.message} Uploaded product image could not be cleaned up: ${cleanupError.message}`);
        }
      }
      throw mutation.error;
    }
    const persistedId = productId || (typeof mutation.data === 'string' ? mutation.data : undefined);
    const shop = shops.find((entry) => entry.id === shopId);
    const imageUrl = image.imagePath
      ? (/^https?:\/\//i.test(image.imagePath)
        ? image.imagePath
        : client.storage.from('product-media').getPublicUrl(image.imagePath).data.publicUrl)
      : '';
    if (persistedId) {
      setProducts((current) => {
        const saved: Product = {
          ...products.find((entry) => entry.id === persistedId),
          ...productData,
          id: persistedId,
          name,
          category: productData.category!,
          description: productData.description?.trim() || '',
          unit,
          price: Number(price),
          purchasePrice: Number(purchasePrice),
          stock: Number(stock),
          shopId,
          shopName: shop?.name || productData.shopName || 'Shop',
          image: imageUrl,
          status: productData.status || 'Enabled',
          discount: discount === null ? '' : `${discount}%`
        };
        return current.some((entry) => entry.id === persistedId)
          ? current.map((entry) => entry.id === persistedId ? saved : entry)
          : [saved, ...current];
      });
    }
  };

  const toggleProductStatus = async (productId: string) => {
    try {
      const product = requireManagedProduct(productId);
      const { error } = await getSupabaseClient().rpc('set_shop_product_status', {
        p_product_id: productId,
        p_shop_id: product.shopId,
        p_enabled: product.status !== 'Enabled'
      });
      if (error) throw error;
      setProducts((current) => current.map((entry) => entry.id === productId
        ? { ...entry, status: product.status === 'Enabled' ? 'Disabled' : 'Enabled' }
        : entry));
      showToast(`Product ${product.status === 'Enabled' ? 'disabled' : 'enabled'}.`);
    } catch (error) {
      showToast(
        `Unable to change product status: ${error instanceof Error ? error.message : 'Unexpected error.'}`,
        'error'
      );
      throw error;
    }
  };

  const updateProduct = async (productId: string, updatedFields: Partial<Product>) => {
    try {
      const product = requireManagedProduct(productId);
      await persistProduct(product.shopId, { ...product, ...updatedFields }, productId);
      showToast('Product updated successfully!');
    } catch (error) {
      showToast(
        `Unable to update product: ${error instanceof Error ? error.message : 'Unexpected error.'}`,
        'error'
      );
      throw error;
    }
  };

  const deleteProduct = async (productId: string) => {
    try {
      const product = requireManagedProduct(productId);
      const { error } = await getSupabaseClient().rpc('delete_shop_product', {
        p_product_id: productId,
        p_shop_id: product.shopId
      });
      if (error) throw error;
      setProducts((current) => current.filter((entry) => entry.id !== productId));
      showToast('Product deleted from inventory', 'info');
    } catch (error) {
      showToast(
        `Unable to delete product: ${error instanceof Error ? error.message : 'Unexpected error.'}`,
        'error'
      );
      throw error;
    }
  };

  const updateShopStatus = (shopId: string, status: Shop['status']) => {
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, status } : s))
    );
    showToast(`Shop status updated to ${status}`);
  };

  const togglePauseShop = (shopId: string) => {
    setShops((prev) =>
      prev.map((s) => {
        if (s.id === shopId) {
          const newStatus = s.status === 'Active' ? 'Suspended' : 'Active';
          return { ...s, status: newStatus };
        }
        return s;
      })
    );
    showToast('Shop operational status updated');
  };

  const deleteShop = (shopId: string) => {
    setShops((prev) => prev.filter((s) => s.id !== shopId));
    showToast('Shop permanently removed from marketplace', 'info');
  };

  const approveShopApplication = async (shopId: string) => {
    const { data, error } = await getSupabaseClient()
      .from('shops')
      .update({
        status: 'active',
        is_verified: true,
        reviewed_at: new Date().toISOString(),
        reviewed_by: currentUser?.id
      })
      .eq('id', shopId)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Pending shop application was not found or is already reviewed.');
    await loadMarketplaceCatalog();
    showToast('Shop application accepted! The shop is now live.', 'success');
  };

  const rejectShopApplication = async (shopId: string, reason: string) => {
    const { data, error } = await getSupabaseClient()
      .from('shops')
      .update({
        status: 'rejected',
        is_verified: false,
        rejection_reason: reason.trim(),
        reviewed_at: new Date().toISOString(),
        reviewed_by: currentUser?.id
      })
      .eq('id', shopId)
      .eq('status', 'pending')
      .select('id')
      .maybeSingle();
    if (error) throw error;
    if (!data) throw new Error('Pending shop application was not found or is already reviewed.');
    await loadMarketplaceCatalog();
    showToast('Shop application rejected with recorded feedback', 'info');
  };

  const settleShopBalance = (shopId: string, type: 'delivery_fees' | 'commission', amount: number, note?: string) => {
    const shop = shops.find((s) => s.id === shopId);
    if (!shop) return;

    setShops((prev) =>
      prev.map((s) => {
        if (s.id === shopId) {
          if (type === 'delivery_fees') {
            return { ...s, unremittedDeliveryFees: 0 };
          } else {
            return { ...s, unpaidCommission: 0 };
          }
        }
        return s;
      })
    );

    const now = new Date();
    const timeStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const newRecord: SettlementRecord = {
      id: `SETTLE-${Date.now().toString().slice(-4)}`,
      shopId: shop.id,
      shopCode: shop.code || shop.id.toUpperCase(),
      shopName: shop.name,
      amount,
      type,
      settledAt: timeStr,
      recordedBy: currentUser?.name ? `${currentUser.name} (Super Admin)` : 'Super Admin Brain',
      status: 'Paid',
      referenceNote: note || (type === 'delivery_fees' ? 'Remitted delivery fees returned to agency for riders' : 'Marketplace commission paid and cleared')
    };

    setSettlementRecords((prev) => [newRecord, ...prev]);
    showToast(`Successfully cleared ${amount.toLocaleString()} RWF and recorded as Paid!`, 'success');
  };

  const uploadShopImage = async (shopId: string, image: string | undefined) => {
    const value = image?.trim();
    if (!value) return null;
    if (!value.startsWith('data:')) {
      let url: URL;
      try {
        url = new URL(value);
      } catch {
        throw new Error('Shop images must be uploaded files or valid HTTP(S) URLs.');
      }
      if (url.protocol !== 'https:' && url.protocol !== 'http:') {
        throw new Error('Shop image URLs must use HTTP or HTTPS.');
      }
      return value;
    }

    let blob = blobFromDataUrl(value);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(blob.type)) {
      throw new Error('Shop images must be JPG, PNG, or WebP.');
    }
    if (blob.size > 15 * 1024 * 1024) throw new Error('Choose an image smaller than 15 MB before upload.');

    try {
      const bitmap = await createImageBitmap(blob);
      const scale = Math.min(1, 1600 / bitmap.width, 1200 / bitmap.height);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const drawingContext = canvas.getContext('2d');
      if (drawingContext) {
        drawingContext.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const optimized = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', 0.82));
        if (optimized) blob = optimized;
      }
      bitmap.close();
    } catch {
      // Keep the original image if this browser cannot resize it.
    }

    const extensions: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp'
    };
    const extension = extensions[blob.type];
    if (!extension) throw new Error('Shop images must be JPG, PNG, or WebP.');
    if (blob.size > 5 * 1024 * 1024) throw new Error('Shop images must be 5 MB or smaller.');

    const path = `${shopId}/${crypto.randomUUID()}.${extension}`;
    const { error } = await getSupabaseClient().storage
      .from('shop-media')
      .upload(path, blob, { upsert: false, contentType: blob.type, cacheControl: '31536000' });
    if (error) throw new Error(`Image upload failed: ${error.message}`);
    return path;
  };

  const updateShopSettings = async (shopId: string, settings: Partial<Shop>) => {
    if (currentUser?.role !== 'admin' && (currentUser?.role !== 'seller' || currentUser.shopId !== shopId)) {
      throw new Error('You are not allowed to update this shop.');
    }

    const uploadedPaths: string[] = [];
    let shopSettingsSaved = false;
    try {
      const existingShop = shops.find((shop) => shop.id === shopId);
      const imageInput = settings.image === existingShop?.image
        ? existingShop?.imagePath || settings.image
        : settings.image;
      const bannerInput = settings.bannerImage === existingShop?.bannerImage
        ? existingShop?.bannerImagePath || settings.bannerImage
        : settings.bannerImage;
      const imagePath = settings.image === undefined ? undefined : await uploadShopImage(shopId, imageInput);
      if (imagePath && !/^https?:\/\//i.test(imagePath)) uploadedPaths.push(imagePath);
      const bannerPath = settings.bannerImage === undefined ? undefined : await uploadShopImage(shopId, bannerInput);
      if (bannerPath && !/^https?:\/\//i.test(bannerPath)) uploadedPaths.push(bannerPath);

      const shopUpdate: Record<string, string | boolean | null> = {};
      if (settings.tagline !== undefined) shopUpdate.tagline = settings.tagline || null;
      if (imagePath !== undefined) shopUpdate.image_path = imagePath;
      if (bannerPath !== undefined) shopUpdate.banner_path = bannerPath;
      if (settings.openTime !== undefined) shopUpdate.open_time = settings.openTime || null;
      if (settings.closeTime !== undefined) shopUpdate.close_time = settings.closeTime || null;
      if (settings.isOpen !== undefined) shopUpdate.is_open = settings.isOpen;

      const client = getSupabaseClient();
      if (Object.keys(shopUpdate).length > 0) {
        const { data, error } = await client
          .from('shops')
          .update(shopUpdate)
          .eq('id', shopId)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('Shop settings were not saved. Check the shop account and database migration.');
      }
      shopSettingsSaved = true;

      const replacedPaths = [
        imagePath !== undefined && existingShop?.imagePath !== imagePath ? existingShop?.imagePath : undefined,
        bannerPath !== undefined && existingShop?.bannerImagePath !== bannerPath ? existingShop?.bannerImagePath : undefined
      ].filter((path): path is string => typeof path === 'string' && !/^https?:\/\//i.test(path));
      if (replacedPaths.length > 0) {
        const { error: cleanupError } = await client.storage.from('shop-media').remove(replacedPaths);
        if (cleanupError) showToast(`Settings saved, but old images could not be removed: ${cleanupError.message}`, 'info');
      }

      if (settings.momoCode !== undefined || settings.momoName !== undefined || settings.momoPhone !== undefined) {
        if ((settings.momoCode !== undefined && settings.momoCode.trim().length < 3)
          || (settings.momoName !== undefined && settings.momoName.trim().length < 2)) {
          throw new Error('Enter a valid merchant code and account name before saving payment details.');
        }
        const payoutUpdate: Record<string, string | null> = {};
        if (settings.momoCode !== undefined) payoutUpdate.merchant_code = settings.momoCode.trim();
        if (settings.momoName !== undefined) payoutUpdate.account_name = settings.momoName.trim();
        if (settings.momoPhone !== undefined) payoutUpdate.phone = settings.momoPhone || null;
        const { data, error } = await client
          .from('shop_payout_accounts')
          .update(payoutUpdate)
          .eq('shop_id', shopId)
          .select('shop_id')
          .maybeSingle();
        if (error) throw error;
        if (!data) throw new Error('Shop payment details were not saved. Contact support to review the merchant account.');
      }

      setShops((current) => current.map((entry) => entry.id !== shopId ? entry : {
        ...entry,
        ...settings,
        imagePath: imagePath ?? entry.imagePath,
        bannerImagePath: bannerPath ?? entry.bannerImagePath,
        image: imagePath ? (/^https?:\/\//i.test(imagePath) ? imagePath : client.storage.from('shop-media').getPublicUrl(imagePath).data.publicUrl) : entry.image,
        bannerImage: bannerPath ? (/^https?:\/\//i.test(bannerPath) ? bannerPath : client.storage.from('shop-media').getPublicUrl(bannerPath).data.publicUrl) : entry.bannerImage
      }));
      showToast('Shop images and settings saved successfully.', 'success');
    } catch (error) {
      if (!shopSettingsSaved && uploadedPaths.length > 0) {
        const { error: cleanupError } = await getSupabaseClient().storage.from('shop-media').remove(uploadedPaths);
        if (cleanupError) {
          throw new Error(`${error instanceof Error ? error.message : 'Shop settings could not be saved.'} Uploaded images could not be cleaned up: ${cleanupError.message}`);
        }
      }
      const message = error instanceof Error ? error.message : 'Shop settings could not be saved.';
      if (/bucket not found|shop-media|open_time|close_time|is_open|shop_payout_accounts|schema cache/i.test(message)) {
        throw new Error(`${message} Apply the Supabase migration supabase/migrations/20261206100000_shop_media_storage.sql, then retry.`);
      }
      throw error;
    }
  };

  const updateDeliveryRules = async (newRules: DeliveryRuleConfig) => {
    if (currentUser?.role !== 'admin') throw new Error('Only an admin can update delivery settings.');
    const client = getSupabaseClient();
    const { data: storedSettings, error: settingsError } = await client
      .from('rider_dispatch_settings')
      .select('offer_timeout_seconds,max_offer_distance_km')
      .eq('singleton', true)
      .maybeSingle();
    if (settingsError) throw new Error(`${settingsError.message} Apply the rider dispatch database migration first.`);
    const { error } = await client.rpc('set_rider_dispatch_settings', {
      p_offer_timeout_seconds: storedSettings?.offer_timeout_seconds ?? 45,
      p_max_offer_distance_km: storedSettings?.max_offer_distance_km ?? 15,
      p_delivery_base_fee_rwf: Math.round(newRules.deliveryBaseFee)
    });
    if (error) throw error;
    setDeliveryRules(newRules);
    showToast('Delivery fee saved to the marketplace database. Other platform settings are saved for this session.', 'success');
  };

  const addNewProduct = async (productData: Partial<Product>) => {
    try {
      if (currentUser?.role !== 'seller' || !currentUser.shopId) {
        throw new Error('An approved shop account is required to add products.');
      }
      await persistProduct(currentUser.shopId, productData);
      showToast(`Product "${productData.name?.trim()}" added to your shop.`);
    } catch (error) {
      showToast(
        `Unable to add product: ${error instanceof Error ? error.message : 'Unexpected error.'}`,
        'error'
      );
      throw error;
    }
  };

  const recordWholesaleRepayment = (accountId: string, amount: number) => {
    setWholesaleAccounts((prev) =>
      prev.map((acc) => {
        if (acc.id === accountId) {
          const newPayments = acc.paymentsRecorded + amount;
          const newOutstanding = Math.max(0, acc.outstandingBalance - amount);
          return {
            ...acc,
            paymentsRecorded: newPayments,
            outstandingBalance: newOutstanding,
            status: newOutstanding === 0 ? 'Good standing' : acc.status
          };
        }
        return acc;
      })
    );
    showToast(`Repayment of ${amount.toLocaleString()} RWF recorded!`);
  };

  // Super Admin: Assign rider to order
  const assignRiderToOrder = (orderId: string, riderId: string) => {
    const selectedRider = riders.find((r) => r.id === riderId);
    if (!selectedRider) return;

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          return {
            ...ord,
            rider: selectedRider,
            status: ord.status === 'Received' ? 'Rider assigned' : ord.status
          };
        }
        return ord;
      })
    );
    showToast(`Rider ${selectedRider.name} manually assigned to Order #${orderId.replace('ord-', '')}!`, 'success');
  };

  // Super Admin: Remove/unassign rider from order
  const removeRiderFromOrder = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          const { rider: _, ...rest } = ord;
          return {
            ...rest,
            status: ord.status === 'Rider assigned' ? 'Received' : ord.status
          } as Order;
        }
        return ord;
      })
    );
    showToast('Rider unassigned from order. Order returned to unassigned pool.', 'info');
  };

  // Super Admin: Approve rider application
  const approveRiderApplication = (riderId: string) => {
    setRiders((prev) =>
      prev.map((r) =>
        r.id === riderId
          ? {
              ...r,
              applicationStatus: 'Approved',
              isVerified: true,
              status: 'Active',
              documents: r.documents?.map((d) => ({ ...d, status: 'Verified' as const }))
            }
          : r
      )
    );
    showToast('Rider application approved! Rider can now accept orders.', 'success');
  };

  // Super Admin: Reject rider application
  const rejectRiderApplication = (riderId: string) => {
    setRiders((prev) =>
      prev.map((r) =>
        r.id === riderId
          ? {
              ...r,
              applicationStatus: 'Rejected',
              isVerified: false,
              status: 'Offline'
            }
          : r
      )
    );
    showToast('Rider application rejected.', 'error');
  };

  // Super Admin: Approve rider wallet withdrawal & record proof
  const approveRiderWithdrawal = async (withdrawalId: string, _proofUrl?: string, transactionRef?: string) => {
    const withdrawal = riderWithdrawals.find((w) => w.id === withdrawalId);
    if (!withdrawal) return;
    const { error } = await getSupabaseClient().rpc('review_rider_withdrawal', {
      p_request_id: withdrawalId,
      p_approve: true,
      p_admin_note: null,
      p_transaction_reference: transactionRef?.trim() || null
    });
    if (error) {
      showToast(`Unable to approve withdrawal: ${error.message}`, 'error');
      return;
    }
    await loadRiderWithdrawals();
    showToast(`Withdrawal approved for ${withdrawal.riderName}. Transfer ${withdrawal.amount.toLocaleString()} RWF and record the actual transaction reference.`, 'success');
  };

  // Super Admin: Reject withdrawal
  const rejectRiderWithdrawal = async (withdrawalId: string) => {
    const { error } = await getSupabaseClient().rpc('review_rider_withdrawal', {
      p_request_id: withdrawalId,
      p_approve: false,
      p_admin_note: 'Rejected by marketplace admin',
      p_transaction_reference: null
    });
    if (error) {
      showToast(`Unable to reject withdrawal: ${error.message}`, 'error');
      return;
    }
    await loadRiderWithdrawals();
    showToast('Withdrawal request rejected. The funds remain in the rider wallet.', 'info');
  };

  // Super Admin: Add Staff Member
  const addStaffMember = (staff: Omit<StaffMember, 'id' | 'createdAt'>) => {
    const newStaff: StaffMember = {
      ...staff,
      id: `staff-${Date.now()}`,
      createdAt: 'Just now'
    };
    setStaffMembers((prev) => [newStaff, ...prev]);
    showToast(`Staff member "${staff.name}" created successfully!`, 'success');
  };

  // Super Admin: Toggle staff active/inactive
  const toggleStaffStatus = (id: string) => {
    setStaffMembers((prev) =>
      prev.map((s) =>
        s.id === id
          ? { ...s, status: s.status === 'Active' ? 'Inactive' : 'Active' }
          : s
      )
    );
    showToast('Staff member status updated!');
  };

  // Super Admin: Add Marketplace Ad
  const addMarketplaceAd = (ad: Omit<MarketplaceAd, 'id' | 'clicks'>) => {
    const newAd: MarketplaceAd = {
      ...ad,
      id: `ad-${Date.now()}`,
      clicks: 0
    };
    setMarketplaceAds((prev) => [newAd, ...prev]);
    showToast(`Marketplace promotion "${ad.title}" created!`, 'success');
  };

  // Super Admin: Toggle Marketplace Ad
  const toggleMarketplaceAd = (id: string) => {
    setMarketplaceAds((prev) =>
      prev.map((ad) =>
        ad.id === id ? { ...ad, active: !ad.active } : ad
      )
    );
    showToast('Promotion banner status updated!');
  };

  // Super Admin: Delete Marketplace Ad
  const deleteMarketplaceAd = (id: string) => {
    setMarketplaceAds((prev) => prev.filter((ad) => ad.id !== id));
    showToast('Promotion banner removed successfully!', 'info');
  };

  // Super Admin: Update Shop Custom Commission
  const updateShopCommission = (shopId: string, commissionRate: number) => {
    setShops((prev) =>
      prev.map((s) =>
        s.id === shopId ? { ...s, commissionRate } : s
      )
    );
    showToast(`Commission rate for shop updated to ${commissionRate}%!`, 'success');
  };

  // Super Admin: Update Staff Feature Permissions
  const updateStaffPermissions = (id: string, permissions: string[]) => {
    setStaffMembers((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, permissions } : s
      )
    );
    showToast('Staff feature access permissions updated!', 'success');
  };

  // Scroll to top on page switch
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [currentPage]);

  return (
    <MarketplaceContext.Provider
      value={{
        currentPage,
        setCurrentPage,
        selectedShopId,
        setSelectedShopId,
        selectedLocation,
        setSelectedLocation,
        navigateToShop,
        currentUser,
        authLoading,
        backendStatus,
        profileCompletionRequired,
        isAuthModalOpen,
        setIsAuthModalOpen,
        authTargetRole,
        openLoginModal,
        closeLoginModal,
        signInWithEmail,
        registerClient,
        signInWithGoogle,
        completeRequiredProfile,
        logoutUser,
        isShopApplicationModalOpen,
        openShopApplicationModal,
        closeShopApplicationModal,
        submitShopApplication,
        getShopApplicationDocuments,
        isRiderApplicationModalOpen,
        openRiderApplicationModal,
        closeRiderApplicationModal,
        submitRiderApplication,
        riderApplications,
        refreshMarketplaceData,
        reviewRiderApplication,
        openRiderApplicationDocument,
        supabaseConfigured,
        globalSearch,
        setGlobalSearch,
        activeCategory,
        setActiveCategory,
        shops,
        products,
        orders,
        wholesaleAccounts,
        deliveryRules,
        notifications,
        markNotificationRead,
        markAllNotificationsRead,
        cart,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        cartTotalCount,
        cartSubtotal,
        cartDeliveryFee,
        cartGrandTotal,
        uploadPaymentProofModalOrder,
        setUploadPaymentProofModalOrder,
        submitPaymentProof,
        updateOrderStatus,
        markOrderPaid,
        rejectPaymentProof,
        cancelOrder,
        refundOrder,
        toggleProductStatus,
        updateProduct,
        deleteProduct,
        updateShopStatus,
        updateShopSettings,
        updateDeliveryRules,
        addNewProduct,
        recordWholesaleRepayment,
        checkoutCart,
        loadOrders,
        completeOrderByCustomer,
        rateRider,
        updateUserProfile,
        riders,
        riderWithdrawals,
        staffMembers,
        marketplaceAds,
        settlementRecords,
        togglePauseShop,
        deleteShop,
        approveShopApplication,
        rejectShopApplication,
        settleShopBalance,
        assignRiderToOrder,
        removeRiderFromOrder,
        approveRiderApplication,
        rejectRiderApplication,
        approveRiderWithdrawal,
        rejectRiderWithdrawal,
        addStaffMember,
        toggleStaffStatus,
        addMarketplaceAd,
        toggleMarketplaceAd,
        deleteMarketplaceAd,
        updateShopCommission,
        updateStaffPermissions,
        toasts,
        showToast
      }}
    >
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = () => {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return context;
};
