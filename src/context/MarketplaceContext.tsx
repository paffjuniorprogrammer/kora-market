import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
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
  PlatformWalletSummary,
  ShopApplicationInput,
  RiderApplication,
  RiderApplicationInput,
  ProductVariant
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
import { getVisitorId } from '../lib/geo';
import { getProductPrice } from '../lib/product';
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
  verifySignupOtp: (email: string, token: string) => Promise<void>;
  resendSignupOtp: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  isPasswordRecovery: boolean;
  updatePasswordAfterRecovery: (password: string) => Promise<void>;
  signupVerificationEmail: string | null;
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
  uploadRiderAgreement: (file: File) => Promise<void>;
  uploadRiderAppRelease: (file: File) => Promise<void>;
  downloadRiderAppRelease: () => Promise<string>;
  riderApplications: RiderApplication[];
  refreshMarketplaceData: () => Promise<void>;
  reviewRiderApplication: (applicationId: string, approve: boolean, reason?: string) => Promise<void>;
  recordShopView: (shopId: string) => void;
  rateShop: (shopId: string, rating: number, review?: string) => Promise<void>;
  enableOfferNotifications: () => Promise<void>;
  orderAlertsEnabled: boolean;
  toggleOrderAlerts: () => Promise<void>;
  openRiderApplicationDocument: (storagePath: string) => Promise<void>;
  supabaseConfigured: boolean;

  // Search & visitor location
  visitorCoordinates: { latitude: number; longitude: number } | null;
  nearbyShopOrder: string[];
  visitorLocationStatus: 'idle' | 'loading' | 'ready' | 'denied' | 'unavailable';
  requestVisitorLocation: () => void;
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
  addToCart: (product: Product, quantity?: number, options?: { size?: string; color?: string; variantId?: string; attributes?: Record<string, string>; image?: string }) => void;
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
  platformWallet: PlatformWalletSummary;
  staffMembers: StaffMember[];
  marketplaceAds: MarketplaceAd[];
  settlementRecords: SettlementRecord[];
  assignRiderToOrder: (orderId: string, riderId: string) => Promise<void>;
  removeRiderFromOrder: (orderId: string) => void;
  approveRiderApplication: (riderId: string) => void;
  rejectRiderApplication: (riderId: string) => void;
  approveRiderWithdrawal: (withdrawalId: string, proofUrl?: string, transactionRef?: string) => Promise<void>;
  rejectRiderWithdrawal: (withdrawalId: string) => Promise<void>;
  addStaffMember: (staff: Omit<StaffMember, 'id' | 'createdAt'>) => Promise<void>;
  toggleStaffStatus: (id: string) => Promise<void>;
  addMarketplaceAd: (ad: Omit<MarketplaceAd, 'id' | 'clicks'>) => Promise<void>;
  toggleMarketplaceAd: (id: string) => Promise<void>;
  deleteMarketplaceAd: (id: string) => Promise<void>;
  recordMarketplaceAdClick: (id: string) => Promise<void>;
  updateShopCommission: (shopId: string, commissionRate: number) => Promise<void>;
  updateStaffPermissions: (id: string, permissions: string[]) => Promise<void>;
  togglePauseShop: (shopId: string) => void;
  deleteShop: (shopId: string) => void;
  approveShopApplication: (shopId: string) => Promise<void>;
  rejectShopApplication: (shopId: string, reason: string) => Promise<void>;
  settleShopBalance: (shopId: string, type: 'delivery_fees' | 'commission', amount: number, note?: string) => Promise<void>;

  // Toast
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPageRaw] = useState<ActivePage>('home');
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [visitorCoordinates, setVisitorCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [nearbyShopOrder, setNearbyShopOrder] = useState<string[]>([]);
  const [visitorLocationStatus, setVisitorLocationStatus] = useState<'idle' | 'loading' | 'ready' | 'denied' | 'unavailable'>('idle');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [signupVerificationEmail, setSignupVerificationEmail] = useState<string | null>(null);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);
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

  const requestVisitorLocation = () => {
    if (!navigator.geolocation) {
      setVisitorLocationStatus('unavailable');
      return;
    }
    setVisitorLocationStatus('loading');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const point = { latitude: coords.latitude, longitude: coords.longitude };
        setVisitorCoordinates(point);
        if (!supabase) {
          setVisitorLocationStatus('ready');
          return;
        }
        void Promise.resolve(getSupabaseClient().rpc('get_nearby_verified_shops', {
          p_latitude: point.latitude,
          p_longitude: point.longitude
        })).then(({ data, error }) => {
          if (error) {
            console.warn('Server-side nearby shop lookup failed:', error.message);
          } else {
            setNearbyShopOrder(((data || []) as { shop_id: string }[]).map((row) => row.shop_id));
          }
          setVisitorLocationStatus('ready');
        }).catch((error: unknown) => {
          console.warn('Server-side nearby shop lookup failed:', error);
          setVisitorLocationStatus('ready');
        });
      },
      (error) => setVisitorLocationStatus(error.code === error.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 }
    );
  };

  useEffect(() => {
    if (currentUser && !visitorCoordinates && visitorLocationStatus === 'idle') {
      // Keep login immediate; GPS resolves in the background and checkout can
      // still use a typed address if the browser denies or cannot find GPS.
      requestVisitorLocation();
    }
  }, [currentUser?.id]);

  const [shops, setShops] = useState<Shop[]>(() => supabase ? [] : INITIAL_SHOPS);
  const [products, setProducts] = useState<Product[]>(() => supabase ? [] : INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(() => supabase ? [] : INITIAL_ORDERS);
  const [wholesaleAccounts, setWholesaleAccounts] = useState<WholesaleAccount[]>(() => supabase ? [] : INITIAL_WHOLESALE);
  const [deliveryRules, setDeliveryRules] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_CONFIG);
  const [notifications, setNotifications] = useState<ShopNotification[]>(() => supabase ? [] : INITIAL_SHOP_NOTIFICATIONS);
  const [riders, setRiders] = useState<Rider[]>(() => supabase ? [] : INITIAL_RIDERS);
  const [riderWithdrawals, setRiderWithdrawals] = useState<RiderWithdrawalRequest[]>([]);
  const [platformWallet, setPlatformWallet] = useState<PlatformWalletSummary>({
    riderFundsBalance: 0, commissionBalance: 0, riderRemittancesReceived: 0, riderPayoutsSent: 0, commissionsReceived: 0, pendingRiderPayouts: 0
  });
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(() => supabase ? [] : INITIAL_STAFF_MEMBERS);
  const [marketplaceAds, setMarketplaceAds] = useState<MarketplaceAd[]>(() => supabase ? [] : INITIAL_MARKETPLACE_ADS);
  const [settlementRecords, setSettlementRecords] = useState<SettlementRecord[]>(() => supabase ? [] : INITIAL_SETTLEMENT_RECORDS);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [uploadPaymentProofModalOrder, setUploadPaymentProofModalOrder] = useState<Order | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [orderAlertsEnabled, setOrderAlertsEnabled] = useState(() => {
    try { return localStorage.getItem('kora-order-alerts-enabled') === 'true'; } catch { return false; }
  });
  const orderAudioContext = useRef<AudioContext | null>(null);
  const catalogLoads = useRef(new Map<string, Promise<void>>());

  const playOrderAlert = useCallback(() => {
    if (!orderAlertsEnabled) return;
    try {
      const AudioContextConstructor = window.AudioContext;
      if (!AudioContextConstructor) return;
      const context = orderAudioContext.current || new AudioContextConstructor();
      orderAudioContext.current = context;
      if (context.state === 'suspended') void context.resume();
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(880, context.currentTime);
      oscillator.frequency.setValueAtTime(1175, context.currentTime + 0.13);
      gain.gain.setValueAtTime(0.0001, context.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.2, context.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.45);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start();
      oscillator.stop(context.currentTime + 0.46);
    } catch (error) {
      console.warn('Order alert sound could not play:', error);
    }
  }, [orderAlertsEnabled]);

  const toggleOrderAlerts = async () => {
    if (orderAlertsEnabled) {
      setOrderAlertsEnabled(false);
      try { localStorage.setItem('kora-order-alerts-enabled', 'false'); } catch { /* Ignore storage restrictions. */ }
      return;
    }
    try {
      if (window.AudioContext) {
        const context = orderAudioContext.current || new window.AudioContext();
        orderAudioContext.current = context;
        await context.resume();
      }
      if ('Notification' in window && Notification.permission === 'default') {
        void Notification.requestPermission();
      }
      try { localStorage.setItem('kora-order-alerts-enabled', 'true'); } catch { /* Ignore storage restrictions. */ }
      setOrderAlertsEnabled(true);
      showToast('New order sound alerts are on for this browser.', 'success');
    } catch {
      showToast('This browser could not enable sound alerts.', 'error');
    }
  };

  const publicShopColumns = 'id, name, slug, tagline, description, category, image_path, banner_path, province, district, sector, cell, street, landmark, latitude, longitude, status, is_verified, created_at, open_time, close_time, is_open, view_count';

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
      : hasRole('seller') && shop?.status === 'active' && shop.is_verified
          ? 'seller'
          : hasRole('client')
            ? 'client'
            : hasRole('rider')
              ? 'client'
              : null;

    if (!accountRole) {
      throw new Error('Your account has no active role. Please contact support.');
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
        await loadRiderApplications(account.user);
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

  const verifySignupOtp = async (email: string, token: string) => {
    const client = getSupabaseClient();
    const { data, error } = await client.auth.verifyOtp({ email: email.trim().toLowerCase(), token: token.trim(), type: 'signup' });
    if (error) throw error;
    if (!data.user) throw new Error('Email verification did not return an account.');
    const phone = String(data.user.user_metadata.phone || '');
    const { error: profileError } = await client.rpc('complete_required_profile', {
      p_phone: phone,
      p_accept_terms: true
    });
    if (profileError) throw profileError;
    setSignupVerificationEmail(null);
    const account = await refreshAccount(data.user);
    showToast(`Email verified. Welcome to Kora Market, ${account.user.name}!`, 'success');
  };

  const resendSignupOtp = async (email: string) => {
    const { error } = await getSupabaseClient().auth.resend({ type: 'signup', email: email.trim().toLowerCase() });
    if (error) throw error;
    showToast('A new verification code has been sent.', 'info');
  };

  const requestPasswordReset = async (email: string) => {
    const { error } = await getSupabaseClient().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${window.location.origin}/`
    });
    if (error) throw error;
    // Keep this generic so the form does not reveal whether an email is registered.
    showToast('If an account uses this email, a password reset link will arrive shortly. New to Kora? You can register instead.', 'info');
  };

  const updatePasswordAfterRecovery = async (password: string) => {
    if (!isPasswordRecovery) throw new Error('Open the password reset link from your email first.');
    const client = getSupabaseClient();
    const { error } = await client.auth.updateUser({ password });
    if (error) throw error;
    setIsPasswordRecovery(false);
    await client.auth.signOut();
    showToast('Your password has been reset. Sign in with the new password.', 'success');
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
    if (error) {
      if (error.code === '23505' || /idx_profiles_unique_(email|phone)/i.test(error.message)) {
        throw new Error('An account may already use this email or phone number. Try signing in or use different details.');
      }
      throw error;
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

    showToast('If this email can be registered, verification instructions will arrive shortly.', 'info');
    setSignupVerificationEmail(cleanEmail);
    setIsAuthModalOpen(true);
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

    const { data, error } = await client.rpc('submit_shop_application_with_location', {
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
      p_momo_merchant_code: input.momoMerchantCode?.trim() || null,
      p_momo_account_name: input.momoAccountName?.trim() || null,
      p_latitude: input.gpsCoordinates?.latitude ?? null,
      p_longitude: input.gpsCoordinates?.longitude ?? null,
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

  const loadRiderApplications = async (viewer: User | null = currentUser) => {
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
      if (viewer?.role === 'admin') setRiders([]);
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
    // The fleet and assignment controls use this same state. Approved applications
    // are the canonical rider identity records; load them for admins from Supabase.
    if (viewer?.role === 'admin') {
      const approvedRows = rows.filter((row) => row.status === 'approved');
      const ids = approvedRows.map((row) => row.user_id);
      const [walletResult, profileResult, withdrawalResult, tripsResult] = ids.length ? await Promise.all([
        client.from('rider_wallet_transactions').select('rider_id,direction,amount_rwf').in('rider_id', ids),
        client.from('rider_profiles').select('user_id,is_active').in('user_id', ids),
        client.from('rider_withdrawal_requests').select('rider_id,amount_rwf').in('rider_id', ids).eq('status', 'pending'),
        client.from('orders').select('rider_id').in('rider_id', ids).eq('status', 'delivered')
      ]) : [{ data: [], error: null }, { data: [], error: null }, { data: [], error: null }, { data: [], error: null }];
      if (walletResult.error) throw walletResult.error;
      if (profileResult.error) throw profileResult.error;
      if (withdrawalResult.error) throw withdrawalResult.error;
      if (tripsResult.error) throw tripsResult.error;
      const walletTotals = new Map<string, number>();
      const earningsTotals = new Map<string, number>();
      const pendingTotals = new Map<string, number>();
      const tripsTotals = new Map<string, number>();
      for (const transaction of (walletResult.data || []) as { rider_id: string; direction: string; amount_rwf: number }[]) {
        walletTotals.set(transaction.rider_id, (walletTotals.get(transaction.rider_id) || 0) + (transaction.direction === 'credit' ? 1 : -1) * Number(transaction.amount_rwf));
        if (transaction.direction === 'credit') earningsTotals.set(transaction.rider_id, (earningsTotals.get(transaction.rider_id) || 0) + Number(transaction.amount_rwf));
      }
      for (const request of (withdrawalResult.data || []) as { rider_id: string; amount_rwf: number }[]) pendingTotals.set(request.rider_id, (pendingTotals.get(request.rider_id) || 0) + Number(request.amount_rwf));
      for (const trip of (tripsResult.data || []) as { rider_id: string }[]) tripsTotals.set(trip.rider_id, (tripsTotals.get(trip.rider_id) || 0) + 1);
      const activeById = new Map(((profileResult.data || []) as { user_id: string; is_active: boolean }[]).map((profile) => [profile.user_id, profile.is_active]));
      setRiders(approvedRows.map((row) => ({
        id: row.user_id, name: row.full_name, letter: row.full_name.charAt(0).toUpperCase(),
        motorcyclePlate: row.motorcycle_plate, rating: 5, tripsCount: tripsTotals.get(row.user_id) || 0,
        status: activeById.get(row.user_id) ? 'Active' : 'Offline', phone: row.phone,
        isVerified: true, walletBalance: (walletTotals.get(row.user_id) || 0) - (pendingTotals.get(row.user_id) || 0),
        totalEarnings: earningsTotals.get(row.user_id) || 0, applicationStatus: 'Approved',
        joinedDate: row.created_at, nationalIdNumber: row.national_id_number
      })));
    }
  };

  const loadAdminPersistentData = async (viewer: User | null = currentUser) => {
    if (!supabase || viewer?.role !== 'admin') {
      setStaffMembers([]);
      setSettlementRecords([]);
      return;
    }
    const client = getSupabaseClient();
    const [staffResult, settlementResult, walletResult] = await Promise.all([
      client.from('platform_staff_members').select('id,full_name,email,phone,role,active,permissions,created_at').order('created_at', { ascending: false }),
      client.from('shop_settlements').select('id,shop_id,shop_name,shop_code,settlement_type,amount_rwf,recorded_by_name,reference_note,created_at').order('created_at', { ascending: false }),
      client.rpc('get_platform_wallet_summary')
    ]);
    if (staffResult.error) throw staffResult.error;
    if (settlementResult.error) throw settlementResult.error;
    if (walletResult.error) throw walletResult.error;
    setStaffMembers(((staffResult.data || []) as any[]).map((row) => ({
      id: row.id, name: row.full_name, email: row.email, phone: row.phone, role: row.role,
      status: row.active ? 'Active' : 'Inactive', permissions: row.permissions || [],
      createdAt: new Date(row.created_at).toLocaleDateString('en-GB')
    })));
    setSettlementRecords(((settlementResult.data || []) as any[]).map((row) => ({
      id: row.id, shopId: row.shop_id, shopName: row.shop_name, shopCode: row.shop_code,
      amount: Number(row.amount_rwf), type: row.settlement_type,
      settledAt: new Date(row.created_at).toLocaleString('en-GB'),
      recordedBy: row.recorded_by_name, status: 'Paid', referenceNote: row.reference_note || undefined
    })));
    const wallet = ((walletResult.data || []) as any[])[0];
    setPlatformWallet(wallet ? {
      riderFundsBalance: Number(wallet.rider_funds_balance_rwf || 0),
      commissionBalance: Number(wallet.commission_balance_rwf || 0),
      riderRemittancesReceived: Number(wallet.rider_remittances_received_rwf || 0),
      riderPayoutsSent: Number(wallet.rider_payouts_sent_rwf || 0),
      commissionsReceived: Number(wallet.commissions_received_rwf || 0),
      pendingRiderPayouts: Number(wallet.pending_rider_payouts_rwf || 0)
    } : { riderFundsBalance: 0, commissionBalance: 0, riderRemittancesReceived: 0, riderPayoutsSent: 0, commissionsReceived: 0, pendingRiderPayouts: 0 });
  };

  const loadMarketplaceCatalog = async (viewer: User | null = currentUser) => {
    const requestKey = viewer?.id || 'public';
    const currentLoad = catalogLoads.current.get(requestKey);
    if (currentLoad) return currentLoad;

    const request = (async () => {
      const client = getSupabaseClient();
      const shopColumns = viewer?.role === 'seller' || viewer?.role === 'admin'
        ? `${publicShopColumns}, phone, email, rejection_reason, commission_rate_percent`
        : publicShopColumns;

      const [shopResult, reviewResult, productResult, costResult, variantResult, galleryResult, adsResult, settingsResult, financeResult] = await Promise.all([
      client
        .from('shops')
        .select(shopColumns)
        .order('created_at', { ascending: false }),
      client.rpc('get_public_shop_review_summary'),
      client
        .from('products')
        .select('id, shop_id, name, category, description, unit, price_rwf, stock_quantity, image_path, status, discount_percent, available_sizes, available_colors')
        .order('created_at', { ascending: false }),
      viewer?.role === 'seller' || viewer?.role === 'admin'
        ? client.from('product_costs').select('product_id, purchase_price_rwf')
        : Promise.resolve({ data: [], error: null }),
      client.from('product_variants').select('id,product_id,sku,attributes,price_rwf,stock_quantity,is_available,image_path'),
      client.from('product_images').select('id,product_id,image_path,sort_order').order('sort_order'),
      client.from('marketplace_ads').select('id,title,subtitle,badge,image_url,target_type,target_value,active,clicks').order('created_at', { ascending: false }),
      client.from('platform_settings').select('sales_commission_percent,rider_commission_percent,delivery_base_fee_rwf,rate_per_km_rwf,rate_per_kg_rwf,support_phone,support_whatsapp,support_email,terms_url,rider_agreement_url,privacy_url,refund_policy_url').eq('singleton', true).single(),
      viewer?.role === 'seller' || viewer?.role === 'admin'
        ? client.rpc('get_shop_financial_balances', { p_shop_id: null })
        : Promise.resolve({ data: [], error: null })
    ]);

    if (shopResult.error) throw shopResult.error;
    if (reviewResult.error) throw reviewResult.error;
    if (productResult.error) throw productResult.error;
    if (costResult.error) throw costResult.error;
    if (variantResult.error) throw variantResult.error;
    if (galleryResult.error) throw galleryResult.error;
    if (adsResult.error) throw adsResult.error;
    if (settingsResult.error) throw settingsResult.error;
    if (financeResult.error) throw financeResult.error;

    const rows = (shopResult.data || []) as unknown as {
      id: string;
      name: string;
      slug: string;
      tagline: string | null;
      description: string | null;
      category: string;
      phone?: string | null;
      email?: string | null;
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
      rejection_reason?: string | null;
      created_at: string;
      open_time: string | null;
      close_time: string | null;
      is_open: boolean;
      view_count: number;
      commission_rate_percent?: number | null;
    }[];
    const reviewStats = new Map<string, { total: number; count: number }>();
    for (const review of (reviewResult.data || []) as { shop_id: string; average_rating: number; review_count: number }[]) {
      reviewStats.set(review.shop_id, {
        total: Number(review.average_rating) * Number(review.review_count),
        count: Number(review.review_count)
      });
    }
    const financesByShop = new Map(((financeResult.data || []) as {
      shop_id: string; total_sales_rwf: number; rider_delivery_owed_rwf: number;
      platform_commission_owed_rwf: number; commission_rate_percent: number;
    }[]).map((finance) => [finance.shop_id, finance]));
    const imageUrl = (bucket: string, path: string | null) => {
      if (!path) return '';
      if (/^(https?:|data:)/i.test(path)) return path;
      return client.storage.from(bucket).getPublicUrl(path).data.publicUrl;
    };
    const shopsById = new Map<string, Shop>();
    const loadedShops: Shop[] = rows.map((row) => {
      const location = [row.sector, row.district, row.province].filter(Boolean).join(', ');
      const ratings = reviewStats.get(row.id) || { total: 0, count: 0 };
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
        rating: ratings.count ? ratings.total / ratings.count : 0,
        reviewsCount: ratings.count,
        viewCount: Number(row.view_count || 0),
        commissionRate: Number(financesByShop.get(row.id)?.commission_rate_percent ?? settingsResult.data.sales_commission_percent),
        totalEarnings: Number(financesByShop.get(row.id)?.total_sales_rwf || 0),
        unremittedDeliveryFees: Number(financesByShop.get(row.id)?.rider_delivery_owed_rwf || 0),
        unpaidCommission: Number(financesByShop.get(row.id)?.platform_commission_owed_rwf || 0),
        openHours: row.open_time && row.close_time ? `${row.open_time} - ${row.close_time}` : 'Hours not set',
        openTime: row.open_time || undefined,
        closeTime: row.close_time || undefined,
        isOpen: row.is_open,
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
      available_sizes: string[] | null;
      available_colors: string[] | null;
    }[];
    const productCosts = new Map(
      ((costResult.data || []) as { product_id: string; purchase_price_rwf: number }[])
        .map((cost) => [cost.product_id, Number(cost.purchase_price_rwf)])
    );
    const variantsByProduct = new Map<string, ProductVariant[]>();
    for (const row of (variantResult.data || []) as {
      id: string; product_id: string; sku: string | null; attributes: Record<string, string>;
      price_rwf: number; stock_quantity: number; is_available: boolean; image_path: string | null;
    }[]) {
      const list = variantsByProduct.get(row.product_id) || [];
      list.push({
        id: row.id, sku: row.sku || undefined, attributes: row.attributes,
        price: Number(row.price_rwf), stock: Number(row.stock_quantity), isAvailable: row.is_available,
        image: imageUrl('product-media', row.image_path)
      });
      variantsByProduct.set(row.product_id, list);
    }
    const galleriesByProduct = new Map<string, string[]>();
    for (const image of (galleryResult.data || []) as { product_id: string; image_path: string }[]) {
      const list = galleriesByProduct.get(image.product_id) || [];
      list.push(imageUrl('product-media', image.image_path));
      galleriesByProduct.set(image.product_id, list);
    }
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
        discount: row.discount_percent === null ? undefined : `${row.discount_percent}%`,
        sizes: row.available_sizes || [],
        colors: row.available_colors || [],
        variants: variantsByProduct.get(row.id) || [],
        images: galleriesByProduct.get(row.id) || []
      }];
    });

    setShops(loadedShops);
    setProducts(loadedProducts);
    setMarketplaceAds(((adsResult.data || []) as any[]).map((row) => ({
      id: row.id, title: row.title, subtitle: row.subtitle, badge: row.badge, imageUrl: row.image_url,
      targetType: row.target_type, targetValue: row.target_value, active: row.active, clicks: Number(row.clicks)
    })));
    setDeliveryRules((rules) => ({
      ...rules,
      salesCommissionPercent: Number(settingsResult.data.sales_commission_percent),
      riderCommissionPercent: Number(settingsResult.data.rider_commission_percent),
      deliveryBaseFee: Number(settingsResult.data.delivery_base_fee_rwf),
      ratePerKm: Number(settingsResult.data.rate_per_km_rwf),
      ratePerKg: Number(settingsResult.data.rate_per_kg_rwf),
      supportPhone: settingsResult.data.support_phone || undefined,
      supportWhatsapp: settingsResult.data.support_whatsapp || undefined,
      supportEmail: settingsResult.data.support_email || undefined,
      termsUrl: settingsResult.data.terms_url || undefined,
      riderAgreementUrl: settingsResult.data.rider_agreement_url || undefined,
      privacyUrl: settingsResult.data.privacy_url || undefined,
      refundPolicyUrl: settingsResult.data.refund_policy_url || undefined
    }));
    setSelectedShopId((current) => current || (loadedShops[0]?.id ?? ''));
      setBackendStatus('ready');
    })();
    catalogLoads.current.set(requestKey, request);
    try {
      await request;
    } finally {
      if (catalogLoads.current.get(requestKey) === request) catalogLoads.current.delete(requestKey);
    }
  };

  const refreshMarketplaceData = async () => {
    await loadMarketplaceCatalog(currentUser);
    if (currentUser?.role === 'admin') {
      await loadRiderApplications(currentUser);
      await loadRiderWithdrawals();
      await loadAdminPersistentData(currentUser);
    }
  };

  const loadOrders = useCallback(async (viewer: User | null = currentUser) => {
    if (!supabase || !viewer) {
      setOrders([]);
      return;
    }

    try {
      const client = getSupabaseClient();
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
            product_variant_id,
            variant_attributes,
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

      const riderByOrderId = new Map<string, { id: string; name: string; phone: string; motorcyclePlate: string }>();
      if ((viewer.role === 'client' || viewer.role === 'admin') && data?.length) {
        const assignedIds = (data as any[]).map((row) => row.rider_id).filter(Boolean);
        if (viewer.role === 'admin' && assignedIds.length) {
          const { data: riderDetails, error: riderDetailsError } = await client
            .from('rider_applications')
            .select('user_id,full_name,phone,motorcycle_plate')
            .in('user_id', assignedIds);
          if (riderDetailsError) console.warn('Assigned rider details could not be loaded:', riderDetailsError.message);
          else {
            const byId = new Map((riderDetails || []).map((rider: any) => [rider.user_id, rider]));
            for (const row of data as any[]) {
              const rider = byId.get(row.rider_id);
              if (rider) riderByOrderId.set(row.id, {
                id: rider.user_id, name: rider.full_name, phone: rider.phone,
                motorcyclePlate: rider.motorcycle_plate
              });
            }
          }
        }
      }
      if ((viewer.role === 'client' || viewer.role === 'seller') && data?.length) {
        const { data: riderDetails, error: riderDetailsError } = await client.rpc('get_customer_order_rider_details', {
          p_order_ids: data.map((row: any) => row.id)
        });
        if (riderDetailsError) {
          console.warn('Assigned rider details could not be loaded:', riderDetailsError.message);
        } else {
          for (const rider of riderDetails || []) {
            riderByOrderId.set(rider.order_id, {
              id: rider.rider_id,
              name: rider.rider_name || 'Assigned rider',
              phone: rider.rider_phone || '',
              motorcyclePlate: rider.motorcycle_plate || ''
            });
          }
        }
      }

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
            image: products.find((product) => product.id === itemRow.product_id)?.image || '',
            unit: '1 unit',
            inStock: true
          },
          quantity: Number(itemRow.quantity),
          price: Number(itemRow.unit_price_rwf),
          variantId: itemRow.product_variant_id || undefined,
          selectedAttributes: itemRow.variant_attributes && Object.keys(itemRow.variant_attributes).length ? itemRow.variant_attributes : undefined
        }));

        // Keep private bucket object paths private; authorized views create short-lived signed URLs.
        const proofUrl = row.payment_proof_path || undefined;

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
          createdAt: row.created_at,
          status: statusMap[row.status] || 'Received',
          paymentStatus: paymentStatusMap[row.payment_status] || 'Not paid',
          paymentProofUrl: proofUrl,
          completedByCustomer: row.completed_by_customer,
          assignedRider: riderByOrderId.get(row.id),
          rider: (viewer.role === 'admin' || viewer.role === 'seller') && riderByOrderId.has(row.id)
            ? {
                id: riderByOrderId.get(row.id)!.id,
                name: riderByOrderId.get(row.id)!.name,
                letter: riderByOrderId.get(row.id)!.name.charAt(0).toUpperCase(),
                motorcyclePlate: riderByOrderId.get(row.id)!.motorcyclePlate,
                phone: riderByOrderId.get(row.id)!.phone,
                rating: 0,
                tripsCount: 0,
                status: 'On Delivery',
                isVerified: true,
                walletBalance: 0,
                totalEarnings: 0,
                applicationStatus: 'Approved',
                joinedDate: ''
              } as Rider
            : undefined,
          notes: row.notes || undefined,
          riderRating: row.rider_rating,
          riderReview: row.rider_review
        };
      });

      setOrders(mappedOrders);
    } catch (err) {
      console.warn('Could not load orders:', err);
    }
  }, [shops, products, riders, currentUser]);

  const openRiderApplicationModal = () => {
    setIsRiderApplicationModalOpen(true);
  };

  const recordShopView = (shopId: string) => {
    if (!supabase) return;
    void getSupabaseClient().rpc('record_shop_view', {
      p_shop_id: shopId,
      p_visitor_id: getVisitorId()
    }).then(({ error }) => {
      if (error) console.warn('Shop view could not be recorded:', error.message);
    });
  };

  const rateShop = async (shopId: string, rating: number, review = '') => {
    if (!supabase) throw new Error('Shop ratings are unavailable while the marketplace database is disconnected.');
    if (!currentUser) throw new Error('Sign in before reviewing a shop.');
    const { error } = await getSupabaseClient().rpc('submit_shop_review', {
      p_shop_id: shopId,
      p_visitor_id: currentUser.id,
      p_rating: rating,
      p_review: review.trim() || null
    });
    if (error) throw error;
    await loadMarketplaceCatalog(currentUser);
    showToast('Thanks. Your shop rating has been saved.');
  };

  const enableOfferNotifications = async () => {
    try {
      if (!currentUser) throw new Error('Sign in before enabling offer notifications.');
      const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
      if (!('Notification' in window) || !('serviceWorker' in navigator) || !('PushManager' in window)) {
        throw new Error('This browser does not support background notifications.');
      }
      if (!publicKey) throw new Error('Offer notifications are not configured yet.');
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') throw new Error('Notifications are disabled in browser settings.');
      const registration = await navigator.serviceWorker.ready;
      const decodeKey = (value: string) => {
        const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4);
        return Uint8Array.from(atob(padded), (character) => character.charCodeAt(0));
      };
      const subscription = await registration.pushManager.getSubscription() || await registration.pushManager.subscribe({
        userVisibleOnly: true, applicationServerKey: decodeKey(publicKey)
      });
      const json = subscription.toJSON();
      const { error } = await getSupabaseClient().rpc('save_offer_push_subscription', {
        p_visitor_id: currentUser.id, p_endpoint: json.endpoint,
        p_p256dh: json.keys?.p256dh, p_auth_key: json.keys?.auth
      });
      if (error) throw error;
      showToast('Offer notifications are enabled on this device.', 'success');
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not enable offer notifications.', 'error');
    }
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

    const { data, error } = await client.rpc('submit_rider_application_with_agreement', {
      p_motorcycle_plate: input.motorcyclePlate.trim(),
      p_national_id_number: input.nationalIdNumber.trim(),
      p_documents: documents,
      p_agreement_url: input.agreementUrl,
      p_agreement_accepted: input.agreementAccepted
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

  const uploadRiderAgreement = async (file: File) => {
    if (!currentUser || currentUser.role !== 'admin') throw new Error('Only an administrator can upload the rider agreement.');
    if (file.type !== 'application/pdf') throw new Error('Upload the rider agreement as a PDF file.');
    if (file.size > 10 * 1024 * 1024) throw new Error('The rider agreement must be 10 MB or smaller.');
    const client = getSupabaseClient();
    const path = `agreements/${crypto.randomUUID()}.pdf`;
    const { error: uploadError } = await client.storage.from('rider-agreements').upload(path, file, {
      upsert: false,
      contentType: 'application/pdf'
    });
    if (uploadError) throw uploadError;
    const url = client.storage.from('rider-agreements').getPublicUrl(path).data.publicUrl;
    const { error } = await client.rpc('set_rider_agreement_url', { p_url: url });
    if (error) {
      await client.storage.from('rider-agreements').remove([path]);
      throw error;
    }
    setDeliveryRules((rules) => ({ ...rules, riderAgreementUrl: url }));
    showToast('Rider agreement uploaded and published.', 'success');
  };

  const uploadRiderAppRelease = async (file: File) => {
    if (!currentUser || currentUser.role !== 'admin') throw new Error('Only an administrator can publish the rider app.');
    if (!file.name.toLowerCase().endsWith('.apk')) throw new Error('Choose the Kora Rider Android APK file.');
    if (file.size > 100 * 1024 * 1024) throw new Error('The rider app APK must be 100 MB or smaller.');
    const client = getSupabaseClient();
    const path = `latest/${Date.now()}-${crypto.randomUUID()}.apk`;
    const { error: uploadError } = await client.storage.from('rider-app-releases').upload(path, file, {
      upsert: false,
      contentType: 'application/vnd.android.package-archive'
    });
    if (uploadError) throw uploadError;
    const { error } = await client.rpc('set_rider_app_release_path', { p_path: path });
    if (error) {
      await client.storage.from('rider-app-releases').remove([path]);
      throw error;
    }
    showToast('Rider app published. Approved riders can download it from their account.', 'success');
  };

  const downloadRiderAppRelease = async () => {
    const client = getSupabaseClient();
    const { data: path, error: pathError } = await client.rpc('get_approved_rider_app_release_path');
    if (pathError) throw pathError;
    if (typeof path !== 'string' || !path) throw new Error('The rider app download is unavailable.');
    const { data, error } = await client.storage.from('rider-app-releases').createSignedUrl(path, 300, { download: 'Kora-Rider.apk' });
    if (error || !data?.signedUrl) throw error || new Error('Could not prepare the rider app download.');
    return data.signedUrl;
  };

  const reviewRiderApplication = async (applicationId: string, approve: boolean, reason?: string) => {
    const { error } = await getSupabaseClient().rpc('review_rider_application', {
      p_application_id: applicationId,
      p_approve: approve,
      p_rejection_reason: reason || null
    });
    if (error) throw error;
    await loadRiderApplications(currentUser);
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
      .select('id,rider_id,amount_rwf,commission_percent,commission_amount_rwf,payout_amount_rwf,status,transaction_reference,requested_at,reviewed_at')
      .order('requested_at', { ascending: false });
    if (error) throw error;
    const requests = (data || []) as {
      id: string; rider_id: string; amount_rwf: number; commission_percent: number; commission_amount_rwf: number; payout_amount_rwf: number; status: 'pending' | 'approved' | 'rejected';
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
        commissionRatePercent: Number(request.commission_percent || 0),
        commissionAmount: Number(request.commission_amount_rwf || 0),
        payoutAmount: Number(request.payout_amount_rwf ?? request.amount_rwf),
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
    });

    let active = true;
    let lastHandledUserId: string | null = null;
    const handleSession = async (authUser: SupabaseAuthUser | null) => {
      if (!authUser) {
        lastHandledUserId = null;
        if (active) {
          setCurrentUser(null);
          setCurrentPageRaw((page) => page === 'seller' || page === 'admin' ? 'home' : page);
          setProfileCompletionRequired(false);
          setOrders([]);
          setRiderApplications([]);
          setNotifications([]);
          setAuthLoading(false);
        }
        return;
      }
      if (lastHandledUserId === authUser.id) return;
      lastHandledUserId = authUser.id;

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
            await loadAdminPersistentData(account.user);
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

    const { data: authListener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' && session?.user) {
        setIsPasswordRecovery(true);
        setIsAuthModalOpen(true);
        setSignupVerificationEmail(null);
        return;
      }
      queueMicrotask(() => {
        void handleSession(session?.user || null);
      });
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refreshCatalog = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void loadMarketplaceCatalog(currentUser).catch((error: unknown) => {
          console.error('Could not refresh live marketplace data:', error);
        });
      }, 250);
    };
    let channel = client
      .channel('public-marketplace-catalog')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, refreshCatalog);
    if (currentUser?.role === 'seller' && currentUser.shopId) {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table: 'shops', filter: `id=eq.${currentUser.shopId}` }, refreshCatalog);
    } else if (currentUser?.role === 'admin') {
      channel = channel.on('postgres_changes', { event: '*', schema: 'public', table: 'shops' }, refreshCatalog);
    }
    channel
      .on('postgres_changes', { event: '*', schema: 'public', table: 'products' }, (payload) => {
        const product = payload.new as { id?: string; name?: string; discount_percent?: number | null; status?: string };
        if (!product.id) return;
        const key = `kora-market-offer-discount-${product.id}`;
        const discount = product.status === 'enabled' ? Number(product.discount_percent) || 0 : 0;
        let previous = '';
        try {
          previous = localStorage.getItem(key) || '';
          localStorage.setItem(key, String(discount));
        } catch {
          // Continue with a foreground notification if local storage is blocked.
        }
        if (!discount || previous === String(discount)) return;
        const message = `${product.name || 'A product'} is now available with a special offer.`;
        showToast(message, 'info');
        if ('Notification' in window && Notification.permission === 'granted') {
          if ('serviceWorker' in navigator) {
            void navigator.serviceWorker.getRegistration().then((registration) => {
              if (registration) {
                void registration.showNotification('New offer on Kora Market', { body: message, icon: '/pwa-icon.svg', badge: '/pwa-icon.svg' });
              } else {
                new Notification('New offer on Kora Market', { body: message, icon: '/pwa-icon.svg' });
              }
            });
          } else {
            void new Notification('New offer on Kora Market', { body: message, icon: '/pwa-icon.svg' });
          }
        }
      })
      .subscribe();
    window.addEventListener('focus', refreshCatalog);
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      window.removeEventListener('focus', refreshCatalog);
      void client.removeChannel(channel);
    };
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (!supabase || !currentUser || (currentUser.role !== 'client' && currentUser.role !== 'seller' && currentUser.role !== 'admin')) return;
    const client = getSupabaseClient();
    let refreshTimer: ReturnType<typeof setTimeout> | undefined;
    const refreshOrders = () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      refreshTimer = setTimeout(() => {
        void loadOrders(currentUser).catch((error: unknown) => console.error('Could not refresh live orders:', error));
        void loadMarketplaceCatalog(currentUser).catch((error: unknown) => console.error('Could not refresh live shop balances:', error));
      }, 200);
    };
    let channel = client.channel(`live-orders-${currentUser.id}`);
    const filter = currentUser.role === 'client'
      ? `customer_id=eq.${currentUser.id}`
      : currentUser.role === 'seller' && currentUser.shopId
        ? `shop_id=eq.${currentUser.shopId}`
        : undefined;
    channel = channel.on('postgres_changes', {
      event: '*', schema: 'public', table: 'orders', ...(filter ? { filter } : {})
    }, (payload) => {
      refreshOrders();
      if (payload.eventType !== 'INSERT' || (currentUser.role !== 'seller' && currentUser.role !== 'admin')) return;
      const order = payload.new as { order_number?: string; shop_id?: string };
      if (currentUser.role === 'seller' && currentUser.shopId && order.shop_id !== currentUser.shopId) return;
      const title = 'New Kora Market order';
      const body = `Order ${order.order_number || ''} has arrived. Open orders to review it.`;
      showToast(body, 'info');
      playOrderAlert();
      if ('Notification' in window && Notification.permission === 'granted') {
        if ('serviceWorker' in navigator) {
          void navigator.serviceWorker.getRegistration().then((registration) => {
            if (registration) void registration.showNotification(title, { body, icon: '/pwa-icon.svg', badge: '/pwa-icon.svg', tag: `order-${order.order_number || Date.now()}` });
            else new Notification(title, { body, icon: '/pwa-icon.svg' });
          });
        } else new Notification(title, { body, icon: '/pwa-icon.svg' });
      }
    }).subscribe((status) => {
      if (status === 'SUBSCRIBED') refreshOrders();
      // The timer below keeps order cards current while a mobile WebSocket is
      // reconnecting or the phone changes networks.
    });
    const pollTimer = window.setInterval(refreshOrders, 5000);
    const refreshOnFocus = () => refreshOrders();
    window.addEventListener('focus', refreshOnFocus);
    document.addEventListener('visibilitychange', refreshOnFocus);
    return () => {
      if (refreshTimer) clearTimeout(refreshTimer);
      window.clearInterval(pollTimer);
      window.removeEventListener('focus', refreshOnFocus);
      document.removeEventListener('visibilitychange', refreshOnFocus);
      void client.removeChannel(channel);
    };
  }, [currentUser?.id, currentUser?.role, currentUser?.shopId, loadOrders, playOrderAlert]);

  useEffect(() => {
    if (!supabase || currentUser?.role !== 'admin') return;
    const refreshFinance = () => {
      void Promise.all([
        loadRiderWithdrawals(),
        loadRiderApplications(currentUser),
        loadAdminPersistentData(currentUser)
      ]).catch((error: unknown) => console.error('Could not refresh live rider finance data:', error));
    };
    refreshFinance();
    const timer = window.setInterval(refreshFinance, 15000);
    return () => window.clearInterval(timer);
  }, [currentUser?.id, currentUser?.role]);

  useEffect(() => {
    if (!supabase || !currentUser) return;
    const client = getSupabaseClient();
    let active = true;
    const refreshApplication = async () => {
      try {
        const { data, error } = await client.auth.getUser();
        if (error) throw error;
        if (!data.user || !active) return;
        const account = await loadAccount(data.user);
        if (active) {
          setCurrentUser(account.user);
          setProfileCompletionRequired(account.profileCompletionRequired);
          if (account.user.role === 'admin') void loadRiderApplications().catch((error: unknown) => console.warn('Rider requests could not refresh:', error));
        }
      } catch (error) {
        console.warn('Rider application status could not refresh:', error);
      }
    };
    let channel = client.channel(`rider-application-status-${currentUser.id}`);
    channel = channel.on('postgres_changes', {
      event: '*', schema: 'public', table: 'rider_applications',
      ...(currentUser.role === 'admin' ? {} : { filter: `user_id=eq.${currentUser.id}` })
    }, () => {
      if (currentUser.role === 'admin') void loadRiderApplications().catch((error: unknown) => console.warn('Rider requests could not refresh:', error));
      else void refreshApplication();
    }).subscribe();
    const refreshApplicationOnFocus = () => {
      if (currentUser.role === 'admin') void loadRiderApplications().catch((error: unknown) => console.warn('Rider requests could not refresh:', error));
      else void refreshApplication();
    };
    window.addEventListener('focus', refreshApplicationOnFocus);
    return () => {
      active = false;
      window.removeEventListener('focus', refreshApplicationOnFocus);
      void client.removeChannel(channel);
    };
  }, [currentUser?.id, currentUser?.role]);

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
  const addToCart = (product: Product, quantity = 1, options: { size?: string; color?: string; variantId?: string; attributes?: Record<string, string>; image?: string } = {}) => {
    if (cart.length > 0 && cart.some((item) => item.product.shopId !== product.shopId)) {
      showToast('An order can only contain items from one shop. Complete or clear your current cart before shopping at another shop.', 'info');
      return;
    }

    const selectedVariant = product.variants?.find((variant) => variant.id === options.variantId);
    if ((product.variants?.length || 0) > 0 && !selectedVariant) {
      showToast('Choose an available product variation before adding it to your cart.', 'error');
      return;
    }
    const availableStock = selectedVariant ? selectedVariant.stock : product.stock;
    if (selectedVariant && (!selectedVariant.isAvailable || selectedVariant.stock < 1)) {
      showToast('This product variation is currently unavailable.', 'error');
      return;
    }
    const attributes = selectedVariant?.attributes || options.attributes || {};
    const optionKey = Object.entries(attributes).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => `${key}:${value}`).join('|');
    const cartKey = `${product.id}::${options.variantId || optionKey || `${options.size || ''}:${options.color || ''}`}`;
    const currentItem = cart.find((item) => item.cartKey === cartKey);
    if ((currentItem?.quantity || 0) + quantity > availableStock) {
      showToast(`Only ${availableStock} available for this option.`, 'error');
      return;
    }
    setCart((prev) => {
      const existing = prev.find((item) => item.cartKey === cartKey);
      const nextQuantity = (existing?.quantity || 0) + quantity;
      if (nextQuantity > availableStock) return prev;
      if (existing) {
        return prev.map((item) =>
          item.cartKey === cartKey
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, {
        product, quantity, price: getProductPrice(product, selectedVariant?.price ?? product.price),
        selectedSize: options.size, selectedColor: options.color, cartKey,
        variantId: selectedVariant?.id, selectedAttributes: Object.keys(attributes).length ? attributes : undefined,
        selectedImage: options.image || selectedVariant?.image || product.image
      }];
    });
    showToast(`Added ${product.name}${Object.values(attributes).length ? ` (${Object.values(attributes).join(' / ')})` : ''} to cart`);
  };

  const removeFromCart = (cartKey: string) => {
    setCart((prev) => prev.filter((item) => (item.cartKey || item.product.id) !== cartKey));
    showToast('Item removed from cart', 'info');
  };

  const updateQuantity = (cartKey: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(cartKey);
      return;
    }
    const target = cart.find((item) => (item.cartKey || item.product.id) === cartKey);
    const stock = target?.variantId
      ? target.product.variants?.find((variant) => variant.id === target.variantId)?.stock ?? target.product.stock
      : target?.product.stock;
    if (stock !== undefined && quantity > stock) {
      showToast(`Only ${stock} available for this option.`, 'error');
      return;
    }
    setCart((prev) => prev.map((item) =>
      (item.cartKey || item.product.id) === cartKey ? { ...item, quantity } : item
    ));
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
      showToast('Sign in or create an account to place an order.', 'info');
      return null;
    }

    const activeSession = await getAuthenticatedSession(currentUser.id);
    if (!activeSession) {
      setCurrentUser(null);
      openLoginModal();
      showToast('Your sign-in session has expired. Sign in again before placing an order.', 'info');
      return null;
    }
    if (!activeSession.user.email_confirmed_at) {
      openLoginModal();
      showToast('Verify your email address before placing an order.', 'info');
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
        const checkoutItems = new Map<string, { product_id: string; variant_id: string | null; quantity: number }>();
        for (const item of cart) {
          const key = `${item.product.id}::${item.variantId || 'product'}`;
          const existing = checkoutItems.get(key);
          checkoutItems.set(key, {
            product_id: item.product.id,
            variant_id: item.variantId || null,
            quantity: (existing?.quantity || 0) + item.quantity
          });
        }
        const itemsPayload = [...checkoutItems.values()];
        const variantNotes = cart
          .filter((item) => item.selectedAttributes && Object.keys(item.selectedAttributes).length)
          .map((item) => `${item.product.name}: ${Object.entries(item.selectedAttributes || {}).map(([key, value]) => `${key} ${value}`).join(' / ')} × ${item.quantity}`)
          .join('; ');
        const completeNotes = [notes?.trim(), variantNotes ? `Selected options: ${variantNotes}` : ''].filter(Boolean).join('\n');

        const { error } = await client.rpc('create_marketplace_order', {
          p_shop_id: shopId,
          p_customer_name: customerName.trim(),
          p_customer_phone: phone.trim(),
          p_delivery_address: address.trim(),
          p_delivery_latitude: gpsCoords?.lat ?? null,
          p_delivery_longitude: gpsCoords?.lng ?? null,
          p_delivery_fee_rwf: cartDeliveryFee,
          p_items: itemsPayload,
          p_notes: completeNotes || null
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
          p_transaction_reference: transactionRef === 'MOMO-PROOF' ? null : transactionRef,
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
        showToast(err instanceof Error ? `Payment proof failed: ${err.message}` : 'Payment proof failed. Please try again.', 'error');
        return;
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
    showToast('Payment proof uploaded! Awaiting review.');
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
    const uploadedExtraPaths: string[] = [];
    let persistedId: string;
    try {
      const galleryResults = await Promise.allSettled((productData.images || []).map(async (galleryImage) => {
        const prepared = await prepareProductImage(shopId, galleryImage);
        if (prepared.uploadedPath) uploadedExtraPaths.push(prepared.uploadedPath);
        return prepared.imagePath;
      }));
      const failedGallery = galleryResults.find((result) => result.status === 'rejected');
      if (failedGallery?.status === 'rejected') throw failedGallery.reason;
      const galleryPaths = galleryResults.flatMap((result) => result.status === 'fulfilled' && result.value ? [result.value] : []);

      const variantResults = await Promise.allSettled((productData.variants || []).map(async (variant) => {
        const prepared = await prepareProductImage(shopId, variant.image);
        if (prepared.uploadedPath) uploadedExtraPaths.push(prepared.uploadedPath);
        return {
          id: variant.id || null,
          sku: variant.sku || null,
          attributes: variant.attributes,
          price_rwf: Math.round(variant.price),
          stock_quantity: Math.round(variant.stock),
          is_available: variant.isAvailable,
          image_path: prepared.imagePath
        };
      }));
      const failedVariant = variantResults.find((result) => result.status === 'rejected');
      if (failedVariant?.status === 'rejected') throw failedVariant.reason;
      const variantRows = variantResults.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []);

      const { data, error } = await client.rpc('save_shop_product', {
        p_product_id: productId || null,
        p_shop_id: shopId,
        p_name: name,
        p_category: productData.category,
        p_description: productData.description?.trim() || null,
        p_unit: unit,
        p_price_rwf: price,
        p_purchase_price_rwf: purchasePrice,
        p_stock_quantity: stock,
        p_image_path: image.imagePath,
        p_discount_percent: discount,
        p_available_sizes: productData.sizes || [],
        p_available_colors: productData.colors || [],
        p_variants: variantRows,
        p_images: galleryPaths.map((image_path, sort_order) => ({ image_path, sort_order }))
      });
      if (error) throw error;
      if (typeof data !== 'string') throw new Error('The product was saved without a product ID. Refresh and check the shop inventory.');
      persistedId = data;
    } catch (error) {
      const cleanupPaths = [image.uploadedPath, ...uploadedExtraPaths].filter((path): path is string => Boolean(path));
      if (cleanupPaths.length) {
        const { error: cleanupError } = await client.storage.from('product-media').remove(cleanupPaths);
        if (cleanupError) {
          throw new Error(`${error instanceof Error ? error.message : 'Product could not be saved.'} Uploaded product images could not be cleaned up: ${cleanupError.message}`);
        }
      }
      throw error;
    }
    if (persistedId && discount !== null && discount > 0 && productData.status !== 'Disabled' && supabase) {
      try {
        const { data: eventId, error: queueError } = await client.rpc('queue_marketplace_offer_push', { p_product_id: persistedId });
        if (queueError) throw queueError;
        if (eventId) {
          const { error: pushError } = await client.functions.invoke('send-marketplace-offer', { body: { event_id: eventId } });
          if (pushError) throw pushError;
        }
      } catch (error) {
        console.warn('Offer saved, but browser notifications could not be sent:', error);
      }
    }
    if (persistedId) {
      try {
        await loadMarketplaceCatalog(currentUser);
      } catch (error) {
        console.warn('Product was saved, but the inventory could not refresh:', error);
        showToast('Product was saved. Reload the page to refresh inventory.', 'info');
      }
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

  const settleShopBalance = async (shopId: string, type: 'delivery_fees' | 'commission', amount: number, note?: string) => {
    const { error } = await getSupabaseClient().rpc('record_shop_settlement', {
      p_shop_id: shopId, p_settlement_type: type, p_amount_rwf: Math.round(amount), p_reference_note: note || null
    });
    if (error) throw error;
    await loadAdminPersistentData(currentUser);
    showToast(`Settlement of ${amount.toLocaleString()} RWF recorded.`, 'success');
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
      const normalized = (value: string | undefined) => value?.trim() || '';
      const payoutFieldsProvided = settings.momoCode !== undefined || settings.momoName !== undefined || settings.momoPhone !== undefined;
      const payoutChanged = payoutFieldsProvided && (
        normalized(settings.momoCode) !== normalized(existingShop?.momoCode)
        || normalized(settings.momoName) !== normalized(existingShop?.momoName)
        || normalized(settings.momoPhone) !== normalized(existingShop?.momoPhone)
      );
      if (payoutChanged && (!settings.momoCode?.trim() || !settings.momoName?.trim())) {
        throw new Error('Enter both a MoMo merchant code and account name before changing payment details.');
      }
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

      if (payoutChanged) {
        if (settings.momoCode!.trim().length < 3 || settings.momoName!.trim().length < 2) {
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
    const { error } = await client.rpc('set_platform_settings', {
      p_sales_commission_percent: newRules.salesCommissionPercent,
      p_delivery_base_fee_rwf: Math.round(newRules.deliveryBaseFee),
      p_rate_per_km_rwf: Math.round(newRules.ratePerKm), p_rate_per_kg_rwf: Math.round(newRules.ratePerKg),
      p_support_phone: newRules.supportPhone || null, p_support_whatsapp: newRules.supportWhatsapp || null,
      p_support_email: newRules.supportEmail || null, p_terms_url: newRules.termsUrl || null,
      p_privacy_url: newRules.privacyUrl || null, p_refund_policy_url: newRules.refundPolicyUrl || null
    });
    if (error) throw error;
    const { error: riderCommissionError } = await client.rpc('set_rider_commission_rate', {
      p_commission_percent: newRules.riderCommissionPercent
    });
    if (riderCommissionError) throw riderCommissionError;
    setDeliveryRules(newRules);
    showToast('Platform settings saved.', 'success');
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
  const assignRiderToOrder = async (orderId: string, riderId: string) => {
    const selectedRider = riders.find((r) => r.id === riderId);
    if (!selectedRider) throw new Error('Select an approved rider before assigning the order.');

    if (supabase) {
      const { error } = await getSupabaseClient().rpc('admin_assign_order_rider', {
        p_order_id: orderId,
        p_rider_id: riderId
      });
      if (error) throw error;
    }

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
    await loadMarketplaceCatalog(currentUser);
    await loadRiderApplications(currentUser);
    await loadAdminPersistentData(currentUser);
    showToast(`Withdrawal approved for ${withdrawal.riderName}. Net payout: ${withdrawal.payoutAmount.toLocaleString()} RWF; commission: ${withdrawal.commissionAmount.toLocaleString()} RWF.`, 'success');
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
    await loadRiderApplications(currentUser);
    await loadAdminPersistentData(currentUser);
    showToast('Withdrawal request rejected. The funds remain in the rider wallet.', 'info');
  };

  // Super Admin: Add Staff Member
  const addStaffMember = async (staff: Omit<StaffMember, 'id' | 'createdAt'>) => {
    if (currentUser?.role !== 'admin') throw new Error('Only an admin can manage platform staff.');
    const { error } = await getSupabaseClient().from('platform_staff_members').insert({
      full_name: staff.name.trim(), email: staff.email.trim().toLowerCase(), phone: staff.phone || '',
      role: staff.role, active: staff.status === 'Active', permissions: staff.permissions || [], created_by: currentUser.id
    });
    if (error) throw error;
    await loadAdminPersistentData(currentUser);
    showToast(`Staff member "${staff.name}" saved.`, 'success');
  };

  // Super Admin: Toggle staff active/inactive
  const toggleStaffStatus = async (id: string) => {
    const member = staffMembers.find((staff) => staff.id === id);
    if (!member) throw new Error('Staff record was not found.');
    const { error } = await getSupabaseClient().from('platform_staff_members').update({ active: member.status !== 'Active' }).eq('id', id);
    if (error) throw error;
    await loadAdminPersistentData(currentUser);
    showToast('Staff record updated.');
  };

  // Super Admin: Add Marketplace Ad
  const addMarketplaceAd = async (ad: Omit<MarketplaceAd, 'id' | 'clicks'>) => {
    if (currentUser?.role !== 'admin') throw new Error('Only an admin can manage marketplace promotions.');
    const { error } = await getSupabaseClient().from('marketplace_ads').insert({
      title: ad.title.trim(), subtitle: ad.subtitle || '', badge: ad.badge || 'Promotion', image_url: ad.imageUrl,
      target_type: ad.targetType, target_value: ad.targetValue || '', active: ad.active, created_by: currentUser.id
    });
    if (error) throw error;
    await loadMarketplaceCatalog(currentUser);
    showToast(`Promotion "${ad.title}" saved.`, 'success');
  };

  // Super Admin: Toggle Marketplace Ad
  const toggleMarketplaceAd = async (id: string) => {
    const ad = marketplaceAds.find((entry) => entry.id === id);
    if (!ad) throw new Error('Promotion was not found.');
    const { error } = await getSupabaseClient().from('marketplace_ads').update({ active: !ad.active }).eq('id', id);
    if (error) throw error;
    await loadMarketplaceCatalog(currentUser);
    showToast('Promotion banner status updated!');
  };

  // Super Admin: Delete Marketplace Ad
  const deleteMarketplaceAd = async (id: string) => {
    const { error } = await getSupabaseClient().from('marketplace_ads').delete().eq('id', id);
    if (error) throw error;
    await loadMarketplaceCatalog(currentUser);
    showToast('Promotion banner removed successfully!', 'info');
  };

  const recordMarketplaceAdClick = async (id: string) => {
    const { error } = await getSupabaseClient().rpc('track_marketplace_ad_click', { p_ad_id: id });
    if (error) console.warn('Promotion click could not be recorded:', error.message);
  };

  // Super Admin: Update Shop Custom Commission
  const updateShopCommission = async (shopId: string, commissionRate: number) => {
    const { error } = await getSupabaseClient().rpc('set_shop_commission', { p_shop_id: shopId, p_commission_rate_percent: commissionRate });
    if (error) throw error;
    await loadMarketplaceCatalog(currentUser);
    showToast(`Commission rate for shop updated to ${commissionRate}%!`, 'success');
  };

  // Super Admin: Update Staff Feature Permissions
  const updateStaffPermissions = async (id: string, permissions: string[]) => {
    const { error } = await getSupabaseClient().from('platform_staff_members').update({ permissions }).eq('id', id);
    if (error) throw error;
    await loadAdminPersistentData(currentUser);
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
        visitorCoordinates,
        nearbyShopOrder,
        visitorLocationStatus,
        requestVisitorLocation,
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
        verifySignupOtp,
        resendSignupOtp,
        requestPasswordReset,
        isPasswordRecovery,
        updatePasswordAfterRecovery,
        signupVerificationEmail,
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
        uploadRiderAgreement,
        uploadRiderAppRelease,
        downloadRiderAppRelease,
        riderApplications,
        refreshMarketplaceData,
        reviewRiderApplication,
        openRiderApplicationDocument,
        recordShopView,
        rateShop,
        enableOfferNotifications,
        orderAlertsEnabled,
        toggleOrderAlerts,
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
        platformWallet,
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
        recordMarketplaceAdClick,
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
