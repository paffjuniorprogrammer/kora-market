import React, { createContext, useContext, useState, useEffect } from 'react';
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
  SettlementRecord
} from '../types';
import { 
  INITIAL_SHOPS, 
  INITIAL_PRODUCTS, 
  INITIAL_ORDERS, 
  INITIAL_WHOLESALE, 
  DEFAULT_DELIVERY_CONFIG, 
  DEMO_USERS, 
  INITIAL_SHOP_NOTIFICATIONS,
  INITIAL_RIDERS,
  INITIAL_WITHDRAWAL_REQUESTS,
  INITIAL_STAFF_MEMBERS,
  INITIAL_MARKETPLACE_ADS,
  INITIAL_SETTLEMENT_RECORDS
} from '../data/mockData';

export type ActivePage = 'home' | 'shops' | 'shop-detail' | 'orders' | 'profile' | 'seller' | 'admin';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}

interface MarketplaceContextType {
  // Navigation & View
  currentPage: ActivePage;
  setCurrentPage: (page: ActivePage) => void;
  selectedShopId: string;
  setSelectedShopId: (shopId: string) => void;
  navigateToShop: (shopId: string) => void;

  // Authentication & Portals
  currentUser: User | null;
  isAuthModalOpen: boolean;
  setIsAuthModalOpen: (open: boolean) => void;
  authTargetRole: UserRole | null;
  openLoginModal: (targetRole?: UserRole) => void;
  closeLoginModal: () => void;
  loginUser: (user: User) => void;
  logoutUser: () => void;
  switchPortal: (role: UserRole) => void;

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
  submitPaymentProof: (orderId: string, proofName: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  markOrderPaid: (orderId: string) => void;
  cancelOrder: (orderId: string) => void;
  refundOrder: (orderId: string) => void;
  toggleProductStatus: (productId: string) => void;
  updateProduct: (productId: string, updatedFields: Partial<Product>) => void;
  deleteProduct: (productId: string) => void;
  updateShopStatus: (shopId: string, status: Shop['status']) => void;
  updateShopSettings: (shopId: string, settings: Partial<Shop>) => void;
  updateDeliveryRules: (newRules: DeliveryRuleConfig) => void;
  addNewProduct: (productData: Partial<Product>) => void;
  recordWholesaleRepayment: (accountId: string, amount: number) => void;
  checkoutCart: (customerName: string, phone: string, address: string) => Order;
  completeOrderByCustomer: (orderId: string, rating?: number, review?: string) => void;
  rateRider: (orderId: string, rating: number, review?: string) => void;
  updateUserProfile: (updates: Partial<User>) => void;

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
  approveRiderWithdrawal: (withdrawalId: string, proofUrl?: string, transactionRef?: string) => void;
  rejectRiderWithdrawal: (withdrawalId: string) => void;
  addStaffMember: (staff: Omit<StaffMember, 'id' | 'createdAt'>) => void;
  toggleStaffStatus: (id: string) => void;
  addMarketplaceAd: (ad: Omit<MarketplaceAd, 'id' | 'clicks'>) => void;
  toggleMarketplaceAd: (id: string) => void;
  deleteMarketplaceAd: (id: string) => void;
  updateShopCommission: (shopId: string, commissionRate: number) => void;
  updateStaffPermissions: (id: string, permissions: string[]) => void;
  togglePauseShop: (shopId: string) => void;
  deleteShop: (shopId: string) => void;
  approveShopApplication: (shopId: string) => void;
  rejectShopApplication: (shopId: string, reason: string) => void;
  settleShopBalance: (shopId: string, type: 'delivery_fees' | 'commission', amount: number, note?: string) => void;

  // Toast
  toasts: Toast[];
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

export const MarketplaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentPage, setCurrentPageRaw] = useState<ActivePage>('home');
  const [selectedShopId, setSelectedShopId] = useState<string>('shop-fresh-market');
  const [selectedLocation, setSelectedLocation] = useState<string>('Musanze, Rwanda');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<string>('All');

  // Authentication State
  const [currentUser, setCurrentUser] = useState<User | null>(DEMO_USERS.client);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);
  const [authTargetRole, setAuthTargetRole] = useState<UserRole | null>(null);

  const [shops, setShops] = useState<Shop[]>(INITIAL_SHOPS);
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [orders, setOrders] = useState<Order[]>(INITIAL_ORDERS);
  const [wholesaleAccounts, setWholesaleAccounts] = useState<WholesaleAccount[]>(INITIAL_WHOLESALE);
  const [deliveryRules, setDeliveryRules] = useState<DeliveryRuleConfig>(DEFAULT_DELIVERY_CONFIG);
  const [notifications, setNotifications] = useState<ShopNotification[]>(INITIAL_SHOP_NOTIFICATIONS);
  const [riders, setRiders] = useState<Rider[]>(INITIAL_RIDERS);
  const [riderWithdrawals, setRiderWithdrawals] = useState<RiderWithdrawalRequest[]>(INITIAL_WITHDRAWAL_REQUESTS);
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(INITIAL_STAFF_MEMBERS);
  const [marketplaceAds, setMarketplaceAds] = useState<MarketplaceAd[]>(INITIAL_MARKETPLACE_ADS);
  const [settlementRecords, setSettlementRecords] = useState<SettlementRecord[]>(INITIAL_SETTLEMENT_RECORDS);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([
    { product: INITIAL_PRODUCTS[0], quantity: 2, price: 1200 },
    { product: INITIAL_PRODUCTS[1], quantity: 1, price: 2000 }
  ]);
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

  const loginUser = (user: User) => {
    setCurrentUser(user);
    closeLoginModal();
    showToast(`Welcome back, ${user.name}!`);

    // Route to appropriate initial page based on role
    if (user.role === 'seller') {
      setCurrentPageRaw('seller');
    } else if (user.role === 'admin') {
      setCurrentPageRaw('admin');
    } else {
      if (currentPage === 'seller' || currentPage === 'admin') {
        setCurrentPageRaw('home');
      }
    }
  };

  const logoutUser = () => {
    setCurrentUser(null);
    setCurrentPageRaw('home');
    showToast('Signed out successfully', 'info');
  };

  const switchPortal = (role: UserRole) => {
    const targetUser = DEMO_USERS[role];
    if (targetUser) {
      setCurrentUser(targetUser);
      if (role === 'seller') {
        setCurrentPageRaw('seller');
        showToast('Switched to Shop Dashboard (Fresh Market)');
      } else if (role === 'admin') {
        setCurrentPageRaw('admin');
        showToast('Switched to Super Admin Dashboard');
      } else {
        setCurrentPageRaw('home');
        showToast('Switched to Customer Marketplace');
      }
    }
  };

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
  const checkoutCart = (customerName: string, phone: string, address: string) => {
    const newOrderNumber = `#KORA-${1050 + orders.length}`;
    const newOrder: Order = {
      id: `order-${Date.now()}`,
      orderNumber: newOrderNumber,
      shopId: cart[0]?.product.shopId || 'shop-fresh-market',
      shopName: cart[0]?.product.shopName || 'Fresh Market',
      customerName,
      customerPhone: phone,
      deliveryAddress: address,
      items: [...cart],
      itemsSubtotal: cartSubtotal,
      deliveryFee: cartDeliveryFee,
      totalPrice: cartGrandTotal,
      placedTime: 'Just now',
      status: 'Received',
      paymentStatus: 'Not paid',
      rider: {
        id: 'rider-kalisa',
        name: 'Kalisa Innocent',
        letter: 'K',
        motorcyclePlate: 'RAD 512 E',
        rating: 4.9,
        tripsCount: 420,
        status: 'Active',
        phone: '+250 788 333 444',
        isVerified: true,
        walletBalance: 18500,
        totalEarnings: 610000,
        applicationStatus: 'Approved',
        joinedDate: '15 Feb 2025'
      }
    };

    setOrders((prev) => [newOrder, ...prev]);

    // Also add a notification for the merchant!
    const newNotification: ShopNotification = {
      id: `notif-${Date.now()}`,
      title: `New Order ${newOrderNumber} Placed!`,
      message: `${customerName} placed an order for ${cart.length} items (${cartGrandTotal.toLocaleString()} RWF).`,
      timestamp: 'Just now',
      type: 'order',
      read: false,
      orderId: newOrder.id
    };
    setNotifications((prev) => [newNotification, ...prev]);

    clearCart();
    setIsCartOpen(false);
    setCurrentPage('orders');
    showToast(`Order ${newOrderNumber} placed! Express rider dispatched.`, 'success');
    return newOrder;
  };

  const submitPaymentProof = (orderId: string, proofName: string) => {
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

  const updateOrderStatus = (orderId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((ord) => (ord.id === orderId ? { ...ord, status } : ord))
    );
    showToast(`Order status updated to "${status}"`);
  };

  const markOrderPaid = (orderId: string) => {
    setOrders((prev) =>
      prev.map((ord) =>
        ord.id === orderId
          ? { ...ord, paymentStatus: 'Paid', status: ord.status === 'Received' ? 'Preparing' : ord.status }
          : ord
      )
    );
    showToast('Order verified & marked as paid!');
  };

  const cancelOrder = (orderId: string) => {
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

  const completeOrderByCustomer = (orderId: string, rating?: number, review?: string) => {
    let assignedRiderId: string | undefined;
    let fee = 0;
    let ordNum = '';

    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          assignedRiderId = ord.rider?.id;
          fee = ord.deliveryFee;
          ordNum = ord.orderNumber;
          return {
            ...ord,
            status: 'Delivered' as OrderStatus,
            completedByCustomer: true,
            riderRating: rating || ord.riderRating,
            riderReview: review || ord.riderReview
          };
        }
        return ord;
      })
    );

    // Credit delivery fee to the rider's wallet balance & complete trip
    if (assignedRiderId) {
      setRiders((prev) =>
        prev.map((r) => {
          if (r.id === assignedRiderId) {
            const newTrips = r.tripsCount + 1;
            const newRating = rating
              ? Number(((r.rating * r.tripsCount + rating) / newTrips).toFixed(1))
              : r.rating;
            return {
              ...r,
              status: 'Active',
              walletBalance: r.walletBalance + fee,
              totalEarnings: r.totalEarnings + fee,
              tripsCount: newTrips,
              rating: newRating
            };
          }
          return r;
        })
      );
    }

    showToast(`Order ${ordNum} marked as received! Rider credited +${fee.toLocaleString()} RWF.`);
  };

  const rateRider = (orderId: string, rating: number, review?: string) => {
    let riderId: string | undefined;
    setOrders((prev) =>
      prev.map((ord) => {
        if (ord.id === orderId) {
          riderId = ord.rider?.id;
          return { ...ord, riderRating: rating, riderReview: review };
        }
        return ord;
      })
    );

    if (riderId) {
      setRiders((prev) =>
        prev.map((r) => {
          if (r.id === riderId) {
            const newRating = Number(((r.rating * 4 + rating) / 5).toFixed(1));
            return { ...r, rating: newRating };
          }
          return r;
        })
      );
    }

    showToast(`Thank you for rating your rider ${rating} stars!`);
  };

  const updateUserProfile = (updates: Partial<User>) => {
    setCurrentUser((prev) => (prev ? { ...prev, ...updates } : null));
    showToast('Customer profile & delivery settings saved!');
  };

  const toggleProductStatus = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) =>
        p.id === productId
          ? { ...p, status: p.status === 'Enabled' ? 'Disabled' : 'Enabled' }
          : p
      )
    );
  };

  const updateProduct = (productId: string, updatedFields: Partial<Product>) => {
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...updatedFields } : p))
    );
    showToast('Product updated successfully!');
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Product deleted from inventory', 'info');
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

  const approveShopApplication = (shopId: string) => {
    setShops((prev) =>
      prev.map((s) => {
        if (s.id === shopId) {
          return {
            ...s,
            status: 'Active',
            isVerified: true
          };
        }
        return s;
      })
    );
    showToast('Shop application accepted! The shop is now live.', 'success');
  };

  const rejectShopApplication = (shopId: string, reason: string) => {
    setShops((prev) =>
      prev.map((s) => {
        if (s.id === shopId) {
          return {
            ...s,
            status: 'Rejected',
            rejectionReason: reason
          };
        }
        return s;
      })
    );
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

  const updateShopSettings = (shopId: string, settings: Partial<Shop>) => {
    setShops((prev) =>
      prev.map((s) => (s.id === shopId ? { ...s, ...settings } : s))
    );
    showToast('Shop profile, hours & MoMo Pay settings saved!');
  };

  const updateDeliveryRules = (newRules: DeliveryRuleConfig) => {
    setDeliveryRules(newRules);
    showToast('Delivery and commission rules saved!');
  };

  const addNewProduct = (productData: Partial<Product>) => {
    const id = `prod-${Date.now()}`;
    const name = productData.name || 'New Product';
    const newProd: Product = {
      id,
      name,
      category: (productData.category as any) || 'Vegetables',
      price: productData.price || 1500,
      purchasePrice: productData.purchasePrice || 1000,
      stock: productData.stock || 20,
      shopId: 'shop-fresh-market',
      shopName: 'Fresh Market',
      image: productData.image || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=600&q=80',
      imageLetter: name.charAt(0).toUpperCase() || 'P',
      gradient: 'from-[#00A896] to-[#028090]',
      status: 'Enabled',
      unit: productData.unit || '1 kg',
      discount: productData.discount || undefined,
      description: productData.description || 'Quality product from local Rwanda sellers.'
    };
    setProducts((prev) => [newProd, ...prev]);
    showToast(`Product "${name}" added to Fresh Market inventory!`);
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
  const approveRiderWithdrawal = (withdrawalId: string, proofUrl?: string, transactionRef?: string) => {
    const withdrawal = riderWithdrawals.find((w) => w.id === withdrawalId);
    if (!withdrawal) return;

    // Deduct from rider's wallet balance
    setRiders((prev) =>
      prev.map((r) => {
        if (r.id === withdrawal.riderId) {
          return {
            ...r,
            walletBalance: Math.max(0, r.walletBalance - withdrawal.amount)
          };
        }
        return r;
      })
    );

    // Update withdrawal record
    setRiderWithdrawals((prev) =>
      prev.map((w) =>
        w.id === withdrawalId
          ? {
              ...w,
              status: 'Approved',
              proofUrl: proofUrl || 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80',
              transactionRef: transactionRef || `MTN-RW-${Math.floor(100000 + Math.random() * 900000)}`,
              processedAt: 'Just now'
            }
          : w
      )
    );
    showToast(`Approved payout of ${withdrawal.amount.toLocaleString()} RWF for ${withdrawal.riderName}!`, 'success');
  };

  // Super Admin: Reject withdrawal
  const rejectRiderWithdrawal = (withdrawalId: string) => {
    setRiderWithdrawals((prev) =>
      prev.map((w) =>
        w.id === withdrawalId
          ? {
              ...w,
              status: 'Rejected',
              processedAt: 'Just now'
            }
          : w
      )
    );
    showToast('Rider withdrawal request rejected. Funds remain in rider wallet.', 'info');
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
        isAuthModalOpen,
        setIsAuthModalOpen,
        authTargetRole,
        openLoginModal,
        closeLoginModal,
        loginUser,
        logoutUser,
        switchPortal,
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
