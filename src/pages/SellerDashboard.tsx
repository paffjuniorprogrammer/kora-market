import React, { useState, useEffect, useRef } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { 
  Plus, 
  Eye, 
  Bell, 
  CheckCircle2, 
  Clock, 
  ShoppingBag, 
  Phone, 
  MapPin, 
  Bike, 
  Search, 
  Edit3, 
  Trash2, 
  Settings, 
  DollarSign, 
  ArrowUpRight, 
  Percent, 
  Store, 
  X, 
  Check, 
  ExternalLink,
  Save,
  PackageCheck,
  CreditCard,
  LayoutDashboard,
  PanelLeft,
  Camera,
  LogOut,
} from 'lucide-react';
import type { Product, Order } from '../types';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { getSignedProofUrl } from '../lib/supabase';
import { ShopImage } from '../components/ShopImage';

export const SellerDashboard: React.FC = () => {
  const { 
    products, 
    orders, 
    wholesaleAccounts, 
    markOrderPaid,
    rejectPaymentProof,
    cancelOrder, 
    updateOrderStatus,
    toggleProductStatus,
    updateProduct,
    deleteProduct,
    addNewProduct,
    recordWholesaleRepayment,
    navigateToShop,
    shops,
    updateShopSettings,
    notifications,
    markNotificationRead,
    markAllNotificationsRead,
    showToast,
    setCurrentPage,
    currentUser,
    logoutUser
  } = useMarketplace();

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'wholesale' | 'settings'>('overview');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [liveTime, setLiveTime] = useState<string>('');

  // Live Kigali clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleDateString('en-GB', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit'
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  // Device file upload refs
  const prodImageInputRef = useRef<HTMLInputElement>(null);
  const bannerImageInputRef = useRef<HTMLInputElement>(null);
  const logoImageInputRef = useRef<HTMLInputElement>(null);

  // Shop details (Fresh Market)
  const currentShop = shops.find((shop) => shop.id === currentUser?.shopId);

  // Notification Drawer State
  const [showNotifications, setShowNotifications] = useState(false);

  // Products State
  const [selectedProductCategory, setSelectedProductCategory] = useState<string>('All');
  const [productSearch, setProductSearch] = useState<string>('');
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Structured Measurement Categories & Presets
  const MEASUREMENT_CATEGORIES = [
    {
      id: 'weight',
      label: '⚖️ Weight (Kg & Grams)',
      units: ['1 kg', '500 g', '250 g', '2 kg', '5 kg bag', '10 kg bag', '25 kg sack', '50 kg sack']
    },
    {
      id: 'volume',
      label: '🥛 Liquid & Volume (Liters & ml)',
      units: ['1 Liter', '500 ml', '250 ml', '2 Liters', '3 Liters', '5 Liters', '20 Liters']
    },
    {
      id: 'count',
      label: '🔢 Pieces & Counts',
      units: ['1 piece', '2 pieces', '3 pieces', '6 pieces (half dozen)', '12 pieces (1 dozen)', '1 pair']
    },
    {
      id: 'packaging',
      label: '🧺 Packaging & Bunches',
      units: ['1 bunch', '1 woven basket', '1 carton / box', '1 tray (30 eggs)', '1 crate', '1 packet']
    },
    {
      id: 'custom',
      label: '✏️ Custom Unit',
      units: []
    }
  ];

  const [measurementCategory, setMeasurementCategory] = useState<'weight' | 'volume' | 'count' | 'packaging' | 'custom'>('weight');

  // New Product Form State
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<Product['category']>('Vegetables');
  const [prodUnit, setProdUnit] = useState('1 kg');
  const [prodPurchasePrice, setProdPurchasePrice] = useState('1000');
  const [prodSellingPrice, setProdSellingPrice] = useState('1500');
  const [prodStock, setProdStock] = useState('50');
  const [prodDiscount, setProdDiscount] = useState('');
  const [prodImage, setProdImage] = useState('https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80');
  const [prodDescription, setProdDescription] = useState('Fresh farm-picked Rwandan produce.');

  // Orders State
  const [orderFilterTab, setOrderFilterTab] = useState<'all' | 'pending' | 'delivery' | 'completed' | 'cancelled'>('all');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);
  const [previewProofModalUrl, setPreviewProofModalUrl] = useState<string | null>(null);

  // Settings State
  const [settingsBannerImage, setSettingsBannerImage] = useState(currentShop?.bannerImage || '');
  const [settingsLogoImage, setSettingsLogoImage] = useState(currentShop?.image || '');
  const [settingsOpenTime, setSettingsOpenTime] = useState(currentShop?.openTime || '07:00');
  const [settingsCloseTime, setSettingsCloseTime] = useState(currentShop?.closeTime || '21:00');
  const [settingsIsOpen, setSettingsIsOpen] = useState(currentShop?.isOpen ?? true);
  const [settingsMomoCode, setSettingsMomoCode] = useState(currentShop?.momoCode || '');
  const [settingsMomoName, setSettingsMomoName] = useState(currentShop?.momoName || '');
  const [settingsMomoPhone, setSettingsMomoPhone] = useState(currentShop?.momoPhone || '');
  const [settingsTagline, setSettingsTagline] = useState(currentShop?.tagline || '');
  const [isSavingSettings, setIsSavingSettings] = useState(false);

  useEffect(() => {
    if (!currentShop) return;
    setSettingsBannerImage(currentShop.bannerImage || '');
    setSettingsLogoImage(currentShop.image || '');
    setSettingsOpenTime(currentShop.openTime || '07:00');
    setSettingsCloseTime(currentShop.closeTime || '21:00');
    setSettingsIsOpen(currentShop.isOpen ?? true);
    setSettingsMomoCode(currentShop.momoCode || '');
    setSettingsMomoName(currentShop.momoName || '');
    setSettingsMomoPhone(currentShop.momoPhone || '');
    setSettingsTagline(currentShop.tagline || '');
  }, [
    currentShop?.id,
    currentShop?.image,
    currentShop?.bannerImage,
    currentShop?.openTime,
    currentShop?.closeTime,
    currentShop?.isOpen,
    currentShop?.momoCode,
    currentShop?.momoName,
    currentShop?.momoPhone,
    currentShop?.tagline
  ]);

  // Filter products for Fresh Market
  const sellerProducts = products.filter((product) => product.shopId === currentShop?.id);
  const sellerOrders = orders.filter((order) => order.shopId === currentShop?.id);

  // Calculations for Overview Tab
  const completedOrders = sellerOrders.filter((o) => o.status === 'Delivered');
  const pendingOrders = sellerOrders.filter((o) => o.status === 'Received' || o.status === 'Accepted' || o.status === 'Preparing');
  const activeDeliveryOrders = sellerOrders.filter((o) => o.status === 'Rider assigned' || o.status === 'Picked up');

  // Total Completed Shop Order Sales (Items Subtotal)
  const completedSalesAmount = completedOrders.reduce((sum, ord) => sum + ord.itemsSubtotal, 0);

  // Amount added as rider amount who completed their orders
  const completedRiderDeliveryAmount = completedOrders.reduce((sum, ord) => sum + ord.deliveryFee, 0);

  // Commission depends on sales (5% platform commission)
  const commissionRatePercent = 5.0;
  const platformCommissionAmount = Math.round(completedSalesAmount * (commissionRatePercent / 100));

  // Net shop earnings
  const netShopEarnings = completedSalesAmount - platformCommissionAmount;

  // Recent completed orders (at least 3)
  const recentCompletedOrders = completedOrders.slice(0, 5);

  // Unread notifications count
  const unreadNotifCount = notifications.filter((n) => !n.read).length;

  // Categories list
  const categoriesList = ['All', 'Vegetables', 'Fruits', 'Grains', 'Pantry', 'Drinks', 'Home', 'Health', 'Fashion', 'Electronics'];

  // Handle Create or Update Product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;

    try {
      const productData = {
        name: prodName,
        category: prodCategory,
        unit: prodUnit,
        purchasePrice: Number(prodPurchasePrice),
        price: Number(prodSellingPrice),
        stock: Number(prodStock),
        discount: prodDiscount.trim() || undefined,
        image: prodImage,
        description: prodDescription
      };
      if (editingProduct) {
        await updateProduct(editingProduct.id, productData);
        setEditingProduct(null);
      } else {
        await addNewProduct(productData);
      }
      setShowAddProductModal(false);
    } catch {
      return;
    }

    // Reset Form
    setProdName('');
    setProdPurchasePrice('1000');
    setProdSellingPrice('1500');
    setProdStock('50');
    setProdDiscount('');
    setProdUnit('1 kg');
  };

  const detectMeasurementCategory = (unitStr: string) => {
    const u = unitStr.toLowerCase();
    if (u.includes('kg') || u.includes('g') || u.includes('gram') || u.includes('sack')) return 'weight';
    if (u.includes('liter') || u.includes('l') || u.includes('ml')) return 'volume';
    if (u.includes('piece') || u.includes('pcs') || u.includes('pair') || u.includes('dozen')) return 'count';
    if (u.includes('bunch') || u.includes('basket') || u.includes('carton') || u.includes('tray') || u.includes('box') || u.includes('crate')) return 'packaging';
    return 'custom';
  };

  const handleOpenEditProduct = (prod: Product) => {
    setEditingProduct(prod);
    setProdName(prod.name);
    setProdCategory(prod.category);
    const unitValue = prod.unit || '1 kg';
    setProdUnit(unitValue);
    setMeasurementCategory(detectMeasurementCategory(unitValue));
    setProdPurchasePrice(prod.purchasePrice ? prod.purchasePrice.toString() : '1000');
    setProdSellingPrice(prod.price.toString());
    setProdStock(prod.stock.toString());
    setProdDiscount(prod.discount || '');
    setProdImage(prod.image);
    setProdDescription(prod.description || '');
  };

  // Handle Save Shop Settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentShop) return;
    setIsSavingSettings(true);
    try {
      await updateShopSettings(currentShop.id, {
        bannerImage: settingsBannerImage,
        image: settingsLogoImage,
        openTime: settingsOpenTime,
        closeTime: settingsCloseTime,
        openHours: `${settingsOpenTime} - ${settingsCloseTime}`,
        isOpen: settingsIsOpen,
        momoCode: settingsMomoCode,
        momoName: settingsMomoName,
        momoPhone: settingsMomoPhone,
        tagline: settingsTagline
      });
    } catch (error) {
      showToast(error instanceof Error ? `Unable to save shop settings: ${error.message}` : 'Unable to save shop settings.', 'error');
    } finally {
      setIsSavingSettings(false);
    }
  };

  // Filter products in table
  const filteredProducts = sellerProducts.filter((p) => {
    const matchesCat = selectedProductCategory === 'All' || p.category === selectedProductCategory;
    const matchesQuery = p.name.toLowerCase().includes(productSearch.toLowerCase()) ||
                         p.category.toLowerCase().includes(productSearch.toLowerCase());
    return matchesCat && matchesQuery;
  });

  // Filter orders in table
  const filteredOrders = sellerOrders.filter((ord) => {
    if (orderFilterTab === 'pending') return ord.status === 'Received' || ord.status === 'Accepted' || ord.status === 'Preparing';
    if (orderFilterTab === 'delivery') return ord.status === 'Rider assigned' || ord.status === 'Picked up';
    if (orderFilterTab === 'completed') return ord.status === 'Delivered';
    if (orderFilterTab === 'cancelled') return ord.status === 'Cancelled';
    return true;
  });

  if (!currentShop) {
    return (
      <div className="max-w-3xl mx-auto px-6 py-16 text-center">
        <h1 className="text-xl font-black text-gray-900">Shop data is not available</h1>
        <p className="mt-2 text-sm text-gray-600">
          Your approved shop could not be loaded. Refresh the page or contact support.
        </p>
        <button
          onClick={() => setCurrentPage('home')}
          className="mt-5 px-4 py-2 rounded-xl bg-[#00A896] text-white font-bold"
        >
          Return to marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24">
      
      {/* ========================================================
          TOP MERCHANT CONTROL BAR (Sticky SaaS Layout like Super Admin)
         ======================================================== */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl sm:rounded-3xl p-3 sm:p-4 border border-gray-100 shadow-xs mb-3 sm:mb-6 sticky top-2 sm:top-4 z-30">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Left: Sidebar Toggle + Brand Identity */}
          <div className="flex items-center space-x-3">
            <button
              onClick={() => setIsSidebarOpen(!isSidebarOpen)}
              className="p-2 rounded-xl bg-gray-50 hover:bg-[#E6F7F5] hover:text-[#00A896] border border-gray-200 text-gray-700 transition-colors cursor-pointer shrink-0"
              title={isSidebarOpen ? 'Collapse Navigation Menu' : 'Expand Navigation Menu'}
            >
              <PanelLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-2.5">
              <ShopImage
                src={currentShop.image}
                name={currentShop.name}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover ring-2 ring-[#056B4E]/20 shadow-xs shrink-0"
              />
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-sm sm:text-base font-black text-gray-900 tracking-tight">
                    {currentShop.name}
                  </h1>
                  <span className={`px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold flex items-center space-x-1 ${
                    settingsIsOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${settingsIsOpen ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
                    <span>{settingsIsOpen ? 'Store Open' : 'Closed'}</span>
                  </span>
                </div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider flex items-center space-x-1.5">
                  <span>Merchant Portal</span>
                  <span>·</span>
                  <span>MoMo: <strong className="text-gray-600">{settingsMomoCode}</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Center: Live Date & Time in Kigali (CAT) */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-gray-50 border border-gray-200/80 rounded-full text-xs text-gray-700 font-semibold">
            <Clock className="w-3.5 h-3.5 text-[#00A896]" />
            <span>{liveTime || 'Tuesday, 24 Nov · 19:45'}</span>
            <span className="text-gray-300">·</span>
            <span className="text-[#056B4E] font-bold">Kigali (CAT)</span>
          </div>

          {/* Right: Quick Portals, Notifications & Seller Profile */}
          <div className="flex items-center space-x-2 self-end md:self-center">
            
            {/* View Storefront Button */}
            <button
              onClick={() => navigateToShop(currentShop.id)}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] rounded-xl text-xs font-semibold transition-colors border border-[#00A896]/20 cursor-pointer"
              title="Preview shop in customer mode"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </button>

            {/* Return to the marketplace without changing account permissions */}
            <button
              onClick={() => setCurrentPage('home')}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold transition-colors border border-gray-200 cursor-pointer"
              title="Switch to Customer Marketplace"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#00A896]" />
              <span>Marketplace</span>
            </button>

            {/* Notification Button */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 rounded-xl bg-gray-50 hover:bg-[#E6F7F5] border border-gray-200 text-gray-700 hover:text-[#00A896] transition-all cursor-pointer relative"
                title="Shop Notifications"
              >
                <Bell className="w-4 h-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#F06522] text-white text-[9px] font-black rounded-full flex items-center justify-center ring-2 ring-white animate-bounce">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification Popover with click-outside backdrop & mobile-optimized overlay */}
              {showNotifications && (
                <>
                  <div 
                    className="fixed inset-0 z-40 bg-black/25 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none"
                    onClick={() => setShowNotifications(false)}
                  />
                  <div 
                    className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-16 sm:top-full sm:mt-2 w-auto sm:w-96 bg-white rounded-3xl shadow-2xl border border-gray-100 p-4 z-50 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between pb-2.5 border-b border-gray-100 shrink-0">
                      <div className="flex items-center space-x-1.5">
                        <Bell className="w-4 h-4 text-[#00A896]" />
                        <h3 className="text-xs font-bold text-gray-900">Store Notifications ({notifications.length})</h3>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={markAllNotificationsRead}
                          className="text-[11px] text-[#00A896] hover:underline font-semibold cursor-pointer"
                        >
                          Mark read
                        </button>
                        <button
                          onClick={() => setShowNotifications(false)}
                          className="p-1 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-50 overflow-y-auto space-y-2 pt-2 flex-1 max-h-72 sm:max-h-80">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-xs text-gray-400">
                          No notifications yet.
                        </div>
                      ) : (
                        notifications.map((notif) => (
                          <div 
                            key={notif.id}
                            onClick={() => {
                              markNotificationRead(notif.id);
                              setShowNotifications(false);
                            }}
                            className={`p-2.5 rounded-2xl text-xs transition-colors cursor-pointer space-y-1 ${
                              notif.read ? 'bg-white hover:bg-gray-50 opacity-80' : 'bg-[#E6F7F5]/50 hover:bg-[#E6F7F5] border border-[#00A896]/20'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-gray-900">{notif.title}</span>
                              <span className="text-[10px] text-gray-400">{notif.timestamp}</span>
                            </div>
                            <p className="text-[11px] text-gray-600 leading-snug">{notif.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Profile Pill & Logout (Like Super Admin) */}
            <div className="flex items-center space-x-2 pl-2 border-l border-gray-200">
              <img
                src={currentUser?.avatar || currentShop.image}
                alt={currentUser?.name || currentShop.name}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-[#056B4E]/30 shrink-0"
              />
              <div className="hidden md:block leading-tight text-left">
                <div className="text-xs font-bold text-gray-900 truncate max-w-[110px]">
                  {currentUser?.name || currentShop.name}
                </div>
                <div className="text-[10px] font-black text-[#056B4E] uppercase">
                  Merchant
                </div>
              </div>
              <button
                onClick={logoutUser}
                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Sign Out of Merchant Portal"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Green Dashboard Sidebar (Collapsible & Fixed/Sticky on Scroll) */}
        {isSidebarOpen && (
          <div className="hidden lg:block lg:col-span-3 space-y-3 sticky top-20 sm:top-[5.5rem] self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto no-scrollbar transition-all duration-200">
            <div className="bg-[#056B4E] rounded-3xl p-5 text-white shadow-md space-y-5">
              <div className="flex items-center space-x-2.5 pb-2 border-b border-emerald-600/40">
                <div className="w-8 h-8 rounded-xl bg-white text-[#056B4E] flex items-center justify-center font-bold text-sm">
                  F
                </div>
                <div>
                  <div className="font-bold text-sm tracking-tight leading-tight">Fresh Market</div>
                  <div className="text-[10px] text-emerald-200">Merchant Portal</div>
                </div>
              </div>

              <nav className="space-y-1.5 text-xs font-semibold">
                <button
                  onClick={() => setActiveTab('overview')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                    activeTab === 'overview'
                      ? 'bg-white text-[#056B4E] font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <DollarSign className="w-4 h-4" />
                  <span>Sales Overview</span>
                </button>

                <button
                  onClick={() => setActiveTab('products')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'products'
                      ? 'bg-white text-[#056B4E] font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <ShoppingBag className="w-4 h-4" />
                    <span>Products Catalog</span>
                  </div>
                  <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    activeTab === 'products' ? 'bg-[#056B4E] text-white' : 'bg-emerald-700 text-emerald-200'
                  }`}>
                    {sellerProducts.length}
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('orders')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'orders'
                      ? 'bg-white text-[#056B4E] font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Clock className="w-4 h-4" />
                    <span>Store Orders</span>
                  </div>
                  {pendingOrders.length > 0 && activeTab !== 'orders' && (
                    <span className="bg-[#F06522] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                      {pendingOrders.length} New
                    </span>
                  )}
                </button>
                {/* Order sub-badges with clean Lucide icons — shown only when Orders tab is active */}
                {activeTab === 'orders' && (
                  <div className="ml-3 mt-0.5 space-y-1 text-[10px] font-semibold">
                    <button
                      onClick={() => { setActiveTab('orders'); setOrderFilterTab('pending'); }}
                      className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        orderFilterTab === 'pending' ? 'bg-[#F06522]/25 text-[#F06522] font-bold' : 'text-emerald-200 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <Clock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>Pending Orders</span>
                      </div>
                      <span className={`font-black px-1.5 py-0.5 rounded-full text-[9px] ${pendingOrders.length > 0 ? 'bg-[#F06522] text-white' : 'bg-emerald-700 text-emerald-300'}`}>
                        {pendingOrders.length}
                      </span>
                    </button>
                    <button
                      onClick={() => { setActiveTab('orders'); setOrderFilterTab('delivery'); }}
                      className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        orderFilterTab === 'delivery' ? 'bg-[#00A896]/25 text-teal-300 font-bold' : 'text-emerald-200 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <Bike className="w-3.5 h-3.5 text-teal-300 shrink-0" />
                        <span>On Delivery</span>
                      </div>
                      <span className={`font-black px-1.5 py-0.5 rounded-full text-[9px] ${activeDeliveryOrders.length > 0 ? 'bg-[#00A896] text-white' : 'bg-emerald-700 text-emerald-300'}`}>
                        {activeDeliveryOrders.length}
                      </span>
                    </button>
                    <button
                      onClick={() => { setActiveTab('orders'); setOrderFilterTab('completed'); }}
                      className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-lg transition-all cursor-pointer ${
                        orderFilterTab === 'completed' ? 'bg-emerald-400/25 text-emerald-300 font-bold' : 'text-emerald-200 hover:bg-white/10'
                      }`}
                    >
                      <div className="flex items-center space-x-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        <span>Completed</span>
                      </div>
                      <span className="font-black px-1.5 py-0.5 rounded-full text-[9px] bg-emerald-700 text-emerald-200">
                        {completedOrders.length}
                      </span>
                    </button>
                  </div>
                )}

                <button
                  onClick={() => setActiveTab('wholesale')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'wholesale'
                      ? 'bg-white text-[#056B4E] font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <CreditCard className="w-4 h-4" />
                    <span>Wholesale Credit</span>
                  </div>
                  <span className="bg-[#F06522] text-white text-[9px] px-1.5 py-0.5 rounded-md font-bold">
                    B2B
                  </span>
                </button>

                <button
                  onClick={() => setActiveTab('settings')}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                    activeTab === 'settings'
                      ? 'bg-white text-[#056B4E] font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>Shop Settings & MoMo</span>
                </button>
              </nav>

              {/* MoMo Fast Info Box */}
              <div className="bg-[#03523B] p-3 rounded-2xl text-xs space-y-1 border border-emerald-600/30">
                <div className="flex items-center justify-between text-emerald-200 text-[10px] uppercase font-bold">
                  <span>MoMo Pay Active</span>
                  <span className="text-emerald-400">● LIVE</span>
                </div>
                <div className="font-extrabold text-white text-sm">Code: {settingsMomoCode}</div>
                <div className="text-[11px] text-emerald-200 truncate">{settingsMomoName}</div>
              </div>
            </div>
          </div>
        )}

        {/* Right Dashboard Content */}
        <div className={`${isSidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-6 transition-all duration-200`}>
          
          {/* ========================================================
              TAB 1: OVERVIEW (COMPACT METRICS, RECENT 3 DELIVERIES)
             ======================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-150">
              
              {/* Header Title */}
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                  <h2 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                    Store Financial Overview & Performance
                  </h2>
                </div>
              </div>

              {/* 4 Financial Stat Cards (2x2 on mobile, 4 columns on desktop for minimal vertical scrolling) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                
                {/* 1. All amount of completed shop orders */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Completed Sales</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-[#00A896] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-black text-gray-900 leading-tight">
                    {completedSalesAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    {completedOrders.length} completed orders
                  </p>
                </div>

                {/* 2. Amount added as rider amount who completed their orders */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Rider Delivery Total</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Bike className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-black text-blue-700 leading-tight">
                    {completedRiderDeliveryAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    Motorcycle dispatch fees
                  </p>
                </div>

                {/* 3. Platform Commission */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Platform Fee</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Percent className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-black text-purple-700 leading-tight">
                    {platformCommissionAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    {commissionRatePercent}% category rate
                  </p>
                </div>

                {/* 4. Net Shop Payout Amount */}
                <div className="bg-gradient-to-br from-[#00A896] to-[#028090] p-3 sm:p-4 rounded-2xl sm:rounded-3xl text-white shadow-md space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-teal-100 truncate">Net Shop Earnings</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                      <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-black text-white leading-tight">
                    {netShopEarnings.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-teal-100 truncate">
                    MoMo settlement balance
                  </p>
                </div>
              </div>

              {/* Pending Orders Notice Alert */}
              {pendingOrders.length > 0 && (
                <div className="bg-[#FFF8F4] border border-[#F06522]/30 rounded-2xl sm:rounded-3xl p-3.5 sm:p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="w-2 h-2 rounded-full bg-[#F06522] animate-ping shrink-0" />
                      <h3 className="text-xs sm:text-sm font-bold text-[#13221C]">
                        {pendingOrders.length} New Pending Order(s) Awaiting Preparation
                      </h3>
                    </div>
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-bold text-[#F06522] hover:underline flex items-center space-x-1 cursor-pointer"
                    >
                      <span>View Orders</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {pendingOrders.map((ord) => (
                      <div key={ord.id} className="bg-white p-3 rounded-xl border border-gray-100 shadow-xs flex items-center justify-between text-xs">
                        <div>
                          <div className="font-extrabold text-gray-900">{ord.orderNumber} · {ord.customerName}</div>
                          <div className="text-gray-500">{ord.items.length} items · {ord.totalPrice.toLocaleString()} RWF</div>
                        </div>
                        <button
                          onClick={() => {
                            setSelectedOrderDetails(ord);
                            setActiveTab('orders');
                          }}
                          className="bg-[#F06522] hover:bg-[#D85312] text-white font-bold px-3 py-1.5 rounded-xl cursor-pointer"
                        >
                          Review
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recent History of at least 3 Completed Orders */}
              <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-gray-100 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <PackageCheck className="w-4 h-4 text-[#00A896]" />
                    <h3 className="text-xs sm:text-base font-bold text-gray-900">
                      Recent Completed Orders History ({recentCompletedOrders.length})
                    </h3>
                  </div>
                  <span className="text-[11px] text-gray-400">Completed deliveries</span>
                </div>

                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#006D5B] to-[#008B7A] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3.5 font-bold">Order #</th>
                        <th className="py-3 px-3 font-bold">Delivered Time</th>
                        <th className="py-3 px-3 font-bold">Customer</th>
                        <th className="py-3 px-3 font-bold">Items Purchased</th>
                        <th className="py-3 px-3 font-bold">Sales Amount</th>
                        <th className="py-3 px-3 font-bold">Rider Fee</th>
                        <th className="py-3 px-3 font-bold">Payment</th>
                        <th className="py-3 px-3 text-right font-bold">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 font-medium text-gray-700">
                      {recentCompletedOrders.map((ord) => (
                        <tr key={ord.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-3 font-bold text-gray-900">{ord.orderNumber}</td>
                          <td className="py-3 px-3 text-gray-500 whitespace-nowrap">{ord.placedTime}</td>
                          <td className="py-3 px-3">
                            <div className="font-semibold text-gray-800">{ord.customerName}</div>
                            <div className="text-[10px] text-gray-400">{ord.customerPhone}</div>
                          </td>
                          <td className="py-3 px-3">
                            {ord.items.map((i) => `${i.product.name} (x${i.quantity})`).join(', ')}
                          </td>
                          <td className="py-3 px-3 font-extrabold text-emerald-700 whitespace-nowrap">
                            {ord.itemsSubtotal.toLocaleString()} RWF
                          </td>
                          <td className="py-3 px-3 text-blue-600 font-semibold whitespace-nowrap">
                            +{ord.deliveryFee.toLocaleString()} RWF
                          </td>
                          <td className="py-3 px-3">
                            <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">
                              Paid (MoMo)
                            </span>
                          </td>
                          <td className="py-3 px-3 text-right">
                            <button
                              onClick={() => {
                                setSelectedOrderDetails(ord);
                                setActiveTab('orders');
                              }}
                              className="text-[#00A896] hover:underline font-bold cursor-pointer"
                            >
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB 2: PRODUCT MANAGEMENT
             ======================================================== */}
          {activeTab === 'products' && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-150">
              
              {/* Header Title & Add Product Trigger */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="flex items-center space-x-2">
                    <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                    <h2 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                      Manage Store Products ({sellerProducts.length})
                    </h2>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setEditingProduct(null);
                    setProdName('');
                    setProdPurchasePrice('1000');
                    setProdSellingPrice('1500');
                    setProdStock('50');
                    setProdDiscount('');
                    setProdUnit('1 kg');
                    setMeasurementCategory('weight');
                    setShowAddProductModal(true);
                  }}
                  className="bg-[#00A896] hover:bg-[#008B7A] text-white font-bold py-2.5 px-4 rounded-2xl text-xs transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add New Product</span>
                </button>
              </div>

              {/* Filter & Search Bar with Category Selector Pills */}
              <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product by name, measurement, category..."
                    className="w-full pl-9 pr-3.5 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs focus:outline-none focus:border-[#00A896] focus:bg-white"
                  />
                </div>

                {/* Category Pills */}
                <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pt-1">
                  {categoriesList.map((cat) => {
                    const isSelected = selectedProductCategory === cat;
                    return (
                      <button
                        key={cat}
                        onClick={() => setSelectedProductCategory(cat)}
                        className={`px-3 py-1 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${
                          isSelected
                            ? 'bg-[#00A896] text-white shadow-xs'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Products Table */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#006D5B] to-[#008B7A] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3 sm:px-4 font-bold">Product</th>
                        <th className="py-3 px-3 font-bold">Category & Unit</th>
                        <th className="py-3 px-3 font-bold">Purchase Price</th>
                        <th className="py-3 px-3 font-bold">Selling Price</th>
                        <th className="py-3 px-3 font-bold">Stock</th>
                        <th className="py-3 px-3 font-bold">Discount</th>
                        <th className="py-3 px-3 font-bold">Status</th>
                        <th className="py-3 px-3 sm:px-4 text-right font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 font-medium text-gray-700">
                      {filteredProducts.map((prod) => {
                        const margin = prod.price - (prod.purchasePrice || 0);
                        const marginPercent = prod.purchasePrice ? Math.round((margin / prod.purchasePrice) * 100) : 35;
                        return (
                          <tr key={prod.id} className="hover:bg-gray-50/70 transition-colors">
                            
                            {/* Product Info with Clear Image */}
                            <td className="py-3 px-3 sm:px-4">
                              <div className="flex items-center space-x-2.5 sm:space-x-3">
                                <img
                                  src={prod.image || undefined}
                                  alt={prod.name}
                                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain bg-gray-50 border border-gray-100 shrink-0"
                                />
                                <div className="leading-tight">
                                  <div className="font-bold text-gray-900">{prod.name}</div>
                                  <div className="text-[10px] text-gray-400 line-clamp-1 max-w-[140px] sm:max-w-xs">{prod.description}</div>
                                </div>
                              </div>
                            </td>

                            {/* Category & Measurement Unit */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="font-semibold text-gray-800">{prod.category}</span>
                              <div className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-1.5 py-0.2 rounded-md inline-block mt-0.5">
                                {prod.unit || '1 unit'}
                              </div>
                            </td>

                            {/* Purchase Price (Cost) */}
                            <td className="py-3 px-3 text-gray-500 whitespace-nowrap">
                              {(prod.purchasePrice || Math.round(prod.price * 0.75)).toLocaleString()} RWF
                            </td>

                            {/* Selling Price & Margin */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="font-extrabold text-[#00A896] text-sm">
                                {prod.price.toLocaleString()} RWF
                              </span>
                              <div className="text-[10px] text-emerald-600 font-semibold">
                                +{margin > 0 ? margin.toLocaleString() : Math.round(prod.price * 0.25).toLocaleString()} RWF ({marginPercent}%)
                              </div>
                            </td>

                            {/* Stock */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                prod.stock > 20 ? 'bg-emerald-100 text-emerald-800' :
                                prod.stock > 0 ? 'bg-amber-100 text-amber-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {prod.stock} in stock
                              </span>
                            </td>

                            {/* Discount */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {prod.discount ? (
                                <span className="bg-[#EF4444] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                                  {prod.discount}
                                </span>
                              ) : (
                                <span className="text-gray-300 text-[11px]">None</span>
                              )}
                            </td>

                            {/* Status: Enabled / Disabled */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <button
                                onClick={() => { void toggleProductStatus(prod.id).catch(() => undefined); }}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-colors cursor-pointer ${
                                  prod.status === 'Enabled'
                                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                    : 'bg-gray-200 text-gray-600 hover:bg-gray-300'
                                }`}
                              >
                                {prod.status === 'Enabled' ? '● Enabled' : '○ Disabled'}
                              </button>
                            </td>

                            {/* Action Buttons: Edit, Delete */}
                            <td className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end space-x-1">
                                <button
                                  onClick={() => handleOpenEditProduct(prod)}
                                  className="p-1.5 rounded-xl text-gray-500 hover:text-[#00A896] hover:bg-[#E6F7F5] transition-colors cursor-pointer"
                                  title="Edit Product, Measurement Unit, Price, Discount, Stock"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (window.confirm(`Delete product "${prod.name}"?`)) {
                                      void deleteProduct(prod.id).catch(() => undefined);
                                    }
                                  }}
                                  className="p-1.5 rounded-xl text-gray-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                  title="Delete Product"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB 3: ORDER PAGE
             ======================================================== */}
          {activeTab === 'orders' && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-150">
              
              {/* Header Title */}
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                  <h2 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                    Store Order Processing & Dispatch
                  </h2>
                </div>
              </div>

              {/* Order Status Tabs */}
              <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar pb-1">
                <button
                  onClick={() => setOrderFilterTab('all')}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    orderFilterTab === 'all'
                      ? 'bg-[#00A896] text-white shadow-xs'
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  All ({sellerOrders.length})
                </button>
                <button
                  onClick={() => setOrderFilterTab('pending')}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    orderFilterTab === 'pending'
                      ? 'bg-[#F06522] text-white shadow-xs'
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  New & Pending ({pendingOrders.length})
                </button>
                <button
                  onClick={() => setOrderFilterTab('delivery')}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    orderFilterTab === 'delivery'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  Out for Delivery ({activeDeliveryOrders.length})
                </button>
                <button
                  onClick={() => setOrderFilterTab('completed')}
                  className={`px-3 py-1.5 rounded-2xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                    orderFilterTab === 'completed'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white border border-gray-200 text-gray-600'
                  }`}
                >
                  Completed ({completedOrders.length})
                </button>
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#006D5B] to-[#008B7A] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3 sm:px-4 font-bold">Order #</th>
                        <th className="py-3 px-3 font-bold">Customer & Location</th>
                        <th className="py-3 px-3 font-bold">Items</th>
                        <th className="py-3 px-3 font-bold">Amount</th>
                        <th className="py-3 px-3 font-bold">Payment Proof</th>
                        <th className="py-3 px-3 font-bold">Assigned Rider</th>
                        <th className="py-3 px-3 font-bold">Order Status</th>
                        <th className="py-3 px-3 sm:px-4 text-right font-bold">Inspect</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50 font-medium text-gray-700">
                      {filteredOrders.map((ord) => (
                        <tr 
                          key={ord.id}
                          onClick={() => setSelectedOrderDetails(ord)}
                          className="hover:bg-[#E6F7F5]/30 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-3 sm:px-4 font-bold text-gray-900">{ord.orderNumber}</td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-gray-900">{ord.customerName}</div>
                            <div className="text-[10px] text-gray-400 line-clamp-1 max-w-[120px] sm:max-w-none">{ord.deliveryAddress}</div>
                          </td>
                          <td className="py-3 px-3">{ord.items.length} items</td>
                          <td className="py-3 px-3 font-extrabold text-[#00A896]">
                            {ord.totalPrice.toLocaleString()} RWF
                          </td>

                          {/* Payment proof clickable pill */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            {ord.paymentProofUrl ? (
                              <button
                                onClick={async (e) => {
                                  e.stopPropagation();
                                  const signedUrl = await getSignedProofUrl(ord.paymentProofUrl!);
                                  setPreviewProofModalUrl(signedUrl);
                                }}
                                className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer"
                              >
                                <span>Receipt</span>
                                <ExternalLink className="w-3 h-3 ml-0.5" />
                              </button>
                            ) : (
                              <span className="text-gray-400 text-[10px]">No proof</span>
                            )}
                          </td>

                          {/* Rider Info */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            {ord.rider ? (
                              <div className="text-xs">
                                <span className="font-semibold text-gray-800">{ord.rider.name}</span>
                                <div className="text-[10px] text-gray-400">{ord.rider.motorcyclePlate}</div>
                              </div>
                            ) : (
                              <span className="text-gray-400 text-[10px]">Unassigned</span>
                            )}
                          </td>

                          {/* Order Status */}
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              ord.status === 'Delivered' ? 'bg-emerald-100 text-emerald-800' :
                              ord.status === 'Received' ? 'bg-[#FFF2EB] text-[#F06522] animate-pulse' :
                              ord.status === 'Rider assigned' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {ord.status}
                            </span>
                          </td>

                          <td className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOrderDetails(ord);
                              }}
                              className="text-[#00A896] hover:underline font-bold"
                            >
                              Review →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          )}

          {/* ========================================================
              TAB 4: WHOLESALE CREDIT
             ======================================================== */}
          {activeTab === 'wholesale' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-gray-100 shadow-sm space-y-5 sm:space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h2 className="text-base sm:text-lg font-bold text-[#13221C]">
                  Wholesale Customer Accounts (Musanze B2B)
                </h2>
                <button
                  onClick={() => showToast('New wholesale customer registration form opened', 'info')}
                  className="bg-[#00A896] hover:bg-[#008B7A] text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
                >
                  + Add Client
                </button>
              </div>

              <div className="space-y-3.5">
                {wholesaleAccounts.map((acc) => (
                  <div key={acc.id} className="p-3.5 sm:p-4 rounded-2xl border border-gray-100 bg-gray-50/70 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5">
                      <div>
                        <h3 className="font-bold text-sm text-gray-900">{acc.customerName}</h3>
                        <p className="text-xs text-gray-500">Credit Limit: {acc.approvedCreditLimit.toLocaleString()} RWF · Due: {acc.dueDate}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold self-start ${
                        acc.status === 'Good standing' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {acc.status}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 bg-white p-2.5 rounded-xl border border-gray-100 text-xs">
                      <div>
                        <span className="text-gray-400">Total Purchases:</span>
                        <div className="font-bold text-gray-800">{acc.purchasesRecorded.toLocaleString()} RWF</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Payments Recorded:</span>
                        <div className="font-bold text-emerald-700">{acc.paymentsRecorded.toLocaleString()} RWF</div>
                      </div>
                      <div>
                        <span className="text-gray-400">Outstanding Balance:</span>
                        <div className="font-extrabold text-[#F06522]">{acc.outstandingBalance.toLocaleString()} RWF</div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => recordWholesaleRepayment(acc.id, 50000)}
                        className="bg-[#00A896] hover:bg-[#008B7A] text-white px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
                      >
                        + Record 50,000 RWF MoMo Payment
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ========================================================
              TAB 5: SHOP SETTINGS & MOMO PAY
             ======================================================== */}
          {activeTab === 'settings' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-gray-100 shadow-sm space-y-5 sm:space-y-6 animate-in fade-in duration-150">
              
              <div className="space-y-0.5 pb-2 border-b border-gray-100">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                  <h2 className="text-lg sm:text-2xl font-black text-gray-900 tracking-tight">
                    Shop Configuration & Payment Settings
                  </h2>
                </div>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-5">
                
                {/* 1. Storefront Front & Banner Images */}
                <div className="space-y-2.5">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                    <Store className="w-4 h-4 text-[#00A896]" />
                    <span>Storefront Images (Front Banner & Logo)</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Banner Cover Photo */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-gray-700">
                          Banner Cover Photo
                        </label>
                        <span className="text-[10px] text-[#00A896] font-bold">Device Upload / URL</span>
                      </div>

                      {/* Hidden native file input for Banner */}
                      <input
                        type="file"
                        ref={bannerImageInputRef}
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                setSettingsBannerImage(reader.result);
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => bannerImageInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] border border-[#00A896]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Upload Banner from Device</span>
                      </button>

                      <input
                        type="text"
                        value={settingsBannerImage}
                        onChange={(e) => setSettingsBannerImage(e.target.value)}
                        placeholder="Or paste banner image URL (https://...)"
                        className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#00A896]"
                      />
                      <div className="h-24 sm:h-28 rounded-2xl overflow-hidden bg-gray-100 border border-gray-200">
                        <ShopImage src={settingsBannerImage} name={`${currentShop?.name || 'Shop'} banner`} className="w-full h-full object-cover" />
                      </div>
                    </div>

                    {/* Shop Logo Photo */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs font-semibold text-gray-700">
                          Shop Logo / Front Photo
                        </label>
                        <span className="text-[10px] text-[#00A896] font-bold">Device Upload / URL</span>
                      </div>

                      {/* Hidden native file input for Logo */}
                      <input
                        type="file"
                        ref={logoImageInputRef}
                        accept="image/*"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onload = () => {
                              if (typeof reader.result === 'string') {
                                setSettingsLogoImage(reader.result);
                              }
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                        className="hidden"
                      />

                      <button
                        type="button"
                        onClick={() => logoImageInputRef.current?.click()}
                        className="w-full py-2 px-3 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] border border-[#00A896]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>Upload Logo from Device</span>
                      </button>

                      <input
                        type="text"
                        value={settingsLogoImage}
                        onChange={(e) => setSettingsLogoImage(e.target.value)}
                        placeholder="Or paste logo image URL (https://...)"
                        className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#00A896]"
                      />
                      <div className="h-24 sm:h-28 rounded-2xl overflow-hidden bg-gray-100 border border-gray-200 flex items-center justify-center">
                        <ShopImage src={settingsLogoImage} name={`${currentShop?.name || 'Shop'} logo`} className="h-full w-24 rounded-xl object-cover sm:w-28" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* 2. Opening & Closing Hours (Used for ordering availability) */}
                <div className="space-y-2.5 pt-3 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                    <Clock className="w-4 h-4 text-[#00A896]" />
                    <span>Opening & Closing Hours (Order Availability)</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Opening Hour
                      </label>
                      <input
                        type="time"
                        value={settingsOpenTime}
                        onChange={(e) => setSettingsOpenTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold focus:outline-none focus:border-[#00A896]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Closing Hour
                      </label>
                      <input
                        type="time"
                        value={settingsCloseTime}
                        onChange={(e) => setSettingsCloseTime(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold focus:outline-none focus:border-[#00A896]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Immediate Store State
                      </label>
                      <button
                        type="button"
                        onClick={() => setSettingsIsOpen(!settingsIsOpen)}
                        className={`w-full py-2.5 px-3 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                          settingsIsOpen
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                            : 'bg-rose-100 text-rose-800 border border-rose-300'
                        }`}
                      >
                        {settingsIsOpen ? '🟢 Accepting Orders (Open)' : '🔴 Temporarily Paused (Closed)'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 3. MTN MoMo Pay Settings */}
                <div className="space-y-2.5 pt-3 border-t border-gray-100">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-1.5">
                    <CreditCard className="w-4 h-4 text-[#F06522]" />
                    <span>MTN MoMo Pay Merchant Settings</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        MoMo Pay Merchant Code
                      </label>
                      <input
                        type="text"
                        value={settingsMomoCode}
                        onChange={(e) => setSettingsMomoCode(e.target.value)}
                        placeholder="e.g. 543210"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-extrabold text-[#00A896] focus:outline-none focus:border-[#00A896]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Account Name on MoMo
                      </label>
                      <input
                        type="text"
                        value={settingsMomoName}
                        onChange={(e) => setSettingsMomoName(e.target.value)}
                        placeholder="e.g. FRESH MARKET MUSANZE"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold focus:outline-none focus:border-[#00A896]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Notification Phone for SMS
                      </label>
                      <input
                        type="tel"
                        value={settingsMomoPhone}
                        onChange={(e) => setSettingsMomoPhone(e.target.value)}
                        placeholder="+250 788 123 456"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-semibold focus:outline-none focus:border-[#00A896]"
                      />
                    </div>
                  </div>

                  {/* Store Tagline */}
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Shop Headline / Tagline
                    </label>
                    <input
                      type="text"
                      value={settingsTagline}
                      onChange={(e) => setSettingsTagline(e.target.value)}
                      placeholder="e.g. Fresh products, better life"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-medium focus:outline-none focus:border-[#00A896]"
                    />
                  </div>
                </div>

                {/* Save Button */}
                <div className="pt-3 border-t border-gray-100 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSavingSettings}
                    className="bg-[#00A896] hover:bg-[#008B7A] text-white font-bold py-3 px-6 rounded-2xl text-xs transition-all shadow-md flex items-center space-x-2 cursor-pointer active:scale-95 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSavingSettings ? 'Saving...' : 'Save Shop Settings & MoMo Code'}</span>
                  </button>
                </div>

              </form>
            </div>
          )}

        </div>

      </div>

      {/* ========================================================
          MODAL: ADD / EDIT PRODUCT WITH MEASUREMENT CATEGORY SELECTION
         ======================================================== */}
      {(showAddProductModal || editingProduct) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-3xl max-w-lg w-full p-4 sm:p-6 space-y-4 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-gray-900">
                  {editingProduct ? 'Edit Store Product' : 'Add New Product to Fresh Market'}
                </h3>
                <p className="text-[11px] text-gray-400">Fill product details, measurement unit, and pricing</p>
              </div>
              <button
                onClick={() => {
                  setShowAddProductModal(false);
                  setEditingProduct(null);
                }}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              
              {/* Product Name */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rwandan Organic Honey 1kg or Kinigi Irish Potatoes"
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                />
              </div>

              {/* Product Category */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Product Category *</label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                >
                  <option value="Vegetables">Vegetables</option>
                  <option value="Fruits">Fruits</option>
                  <option value="Grains">Grains</option>
                  <option value="Pantry">Pantry</option>
                  <option value="Drinks">Drinks</option>
                  <option value="Home">Home</option>
                  <option value="Health">Health</option>
                  <option value="Fashion">Fashion</option>
                  <option value="Electronics">Electronics</option>
                </select>
              </div>

              {/* ========================================================
                  STRUCTURED MEASUREMENT CATEGORIES & PRESETS
                 ======================================================== */}
              <div className="bg-gray-50/80 p-3 sm:p-3.5 rounded-2xl border border-gray-200/80 space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block font-bold text-gray-800">
                    Measurement Category & Unit *
                  </label>
                  <span className="text-[10px] text-gray-400">Pick type then tap unit</span>
                </div>

                {/* Category Tabs for Measurement */}
                <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar pb-1">
                  {MEASUREMENT_CATEGORIES.map((mCat) => (
                    <button
                      key={mCat.id}
                      type="button"
                      onClick={() => setMeasurementCategory(mCat.id as any)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                        measurementCategory === mCat.id
                          ? 'bg-[#00A896] text-white shadow-xs'
                          : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {mCat.label}
                    </button>
                  ))}
                </div>

                {/* Predefined Unit Pills */}
                {measurementCategory !== 'custom' && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {MEASUREMENT_CATEGORIES.find((m) => m.id === measurementCategory)?.units.map((u) => (
                      <button
                        key={u}
                        type="button"
                        onClick={() => setProdUnit(u)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                          prodUnit === u
                            ? 'bg-[#00A896] text-white font-bold shadow-xs'
                            : 'bg-white border border-gray-200 text-gray-700 hover:border-[#00A896]'
                        }`}
                      >
                        {u}
                      </button>
                    ))}
                  </div>
                )}

                {/* Active Unit Input */}
                <div className="pt-1">
                  <div className="flex items-center space-x-2">
                    <input
                      type="text"
                      required
                      value={prodUnit}
                      onChange={(e) => setProdUnit(e.target.value)}
                      placeholder="e.g. 1 kg, 500 g, 1 basket, 6 pieces"
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896] font-bold text-gray-900"
                    />
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-100 px-2 py-1 rounded-lg shrink-0">
                      Unit: {prodUnit || 'Not set'}
                    </span>
                  </div>
                  <p className="text-[10px] text-gray-500 mt-1">
                    Customer pricing view: <strong>{prodSellingPrice ? Number(prodSellingPrice).toLocaleString() + ' RWF' : '0 RWF'}</strong> per <strong>{prodUnit || '1 unit'}</strong>
                  </p>
                </div>
              </div>

              {/* Purchase Price & Selling Price */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Purchase Price (Cost)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      value={prodPurchasePrice}
                      onChange={(e) => setProdPurchasePrice(e.target.value)}
                      placeholder="1000"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]">RWF</span>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">
                    Selling Price (Retail)
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      required
                      value={prodSellingPrice}
                      onChange={(e) => setProdSellingPrice(e.target.value)}
                      placeholder="1500"
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896] font-bold text-[#00A896]"
                    />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px]">RWF</span>
                  </div>
                </div>
              </div>

              {/* Stock Quantity & Discount Tag */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-gray-700 mb-1">Stock Quantity *</label>
                  <input
                    type="number"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(e.target.value)}
                    placeholder="50"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Discount Percentage</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={prodDiscount}
                    onChange={(e) => setProdDiscount(e.target.value)}
                    placeholder="e.g. 15"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                  />
                </div>
              </div>

              {/* Product Image: Upload from Device / Camera or URL */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-gray-700">Product Image *</label>
                  <span className="text-[10px] text-[#00A896] font-bold">Device Upload & Camera Supported</span>
                </div>

                {/* Hidden native file input for Product */}
                <input
                  type="file"
                  ref={prodImageInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setProdImage(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                />

                <div className="mb-2">
                  <button
                    type="button"
                    onClick={() => prodImageInputRef.current?.click()}
                    className="w-full py-2 px-3 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] border border-[#00A896]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Upload Photo from Device / Camera</span>
                  </button>
                </div>

                <div className="flex space-x-2">
                  <input
                    type="text"
                    required
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder="Or paste image URL (https://...)"
                    className="flex-1 px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#00A896]"
                  />
                  <img
                    src={prodImage || undefined}
                    alt="Preview"
                    className="w-9 h-9 rounded-xl object-cover bg-gray-100 border border-gray-200 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=100&q=80';
                    }}
                  />
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Tell customers about quality, origin, farm-freshness..."
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                />
              </div>

              <div className="flex space-x-2.5 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowAddProductModal(false);
                    setEditingProduct(null);
                  }}
                  className="w-1/2 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2.5 rounded-xl bg-[#00A896] hover:bg-[#008B7A] text-white font-bold cursor-pointer shadow-md transition-all active:scale-95"
                >
                  {editingProduct ? 'Save Changes' : 'Publish Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: ORDER DETAILS
         ======================================================== */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div 
            className="bg-white rounded-3xl max-w-xl w-full p-4 sm:p-6 space-y-4 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900">
                  Order Details: {selectedOrderDetails.orderNumber}
                </h3>
                <p className="text-xs text-gray-400">Placed {selectedOrderDetails.placedTime}</p>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Customer Details Box */}
            <div className="bg-[#E6F7F5]/40 border border-[#00A896]/20 p-3.5 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#00A896] uppercase text-[10px] tracking-wider">Customer Information</span>
                <a
                  href={`tel:${selectedOrderDetails.customerPhone}`}
                  className="inline-flex items-center space-x-1 bg-[#00A896] text-white px-2.5 py-1 rounded-xl font-bold cursor-pointer hover:bg-[#008B7A]"
                >
                  <Phone className="w-3 h-3" />
                  <span>Call Client</span>
                </a>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-gray-800">
                <div>
                  <span className="text-gray-400 text-[10px]">Client Name:</span>
                  <div className="font-bold">{selectedOrderDetails.customerName}</div>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px]">Phone Number:</span>
                  <div className="font-semibold">{selectedOrderDetails.customerPhone}</div>
                </div>
              </div>
              <div>
                <span className="text-gray-400 text-[10px]">Delivery Location:</span>
                <div className="font-medium text-gray-700 flex items-center space-x-1">
                  <MapPin className="w-3.5 h-3.5 text-[#00A896] shrink-0" />
                  <span>{selectedOrderDetails.deliveryAddress}</span>
                </div>
              </div>
            </div>

            {/* Rider Details Box */}
            <div className="bg-blue-50/50 border border-blue-100 p-3.5 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-700 uppercase text-[10px] tracking-wider">Assigned Motorcycle Rider</span>
                {selectedOrderDetails.rider && (
                  <a
                    href={`tel:${selectedOrderDetails.rider.phone}`}
                    className="inline-flex items-center space-x-1 bg-blue-600 text-white px-2.5 py-1 rounded-xl font-bold cursor-pointer hover:bg-blue-700"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call Rider</span>
                  </a>
                )}
              </div>
              {selectedOrderDetails.rider ? (
                <div className="grid grid-cols-2 gap-2 text-gray-800">
                  <div>
                    <span className="text-gray-400 text-[10px]">Rider Name:</span>
                    <div className="font-bold">{selectedOrderDetails.rider.name}</div>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px]">Plate Number:</span>
                    <div className="font-semibold">{selectedOrderDetails.rider.motorcyclePlate}</div>
                  </div>
                </div>
              ) : (
                <p className="text-gray-400 italic">No rider assigned yet. Platform will auto-dispatch on preparation.</p>
              )}
            </div>

            {/* Order Items Table */}
            <div className="space-y-2 text-xs">
              <div className="font-bold text-gray-900">Purchased Items</div>
              <div className="border border-gray-100 rounded-2xl overflow-hidden divide-y divide-gray-50">
                {selectedOrderDetails.items.map((item, idx) => (
                  <div key={idx} className="p-2.5 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <img src={item.product.image || undefined} alt={item.product.name} className="w-8 h-8 rounded-lg object-contain bg-gray-50" />
                      <div>
                        <div className="font-bold text-gray-800">{item.product.name}</div>
                        <div className="text-[10px] text-gray-400">{item.product.unit || '1 unit'} · {item.quantity} qty</div>
                      </div>
                    </div>
                    <div className="font-extrabold text-gray-900">
                      {(item.price * item.quantity).toLocaleString()} RWF
                    </div>
                  </div>
                ))}
              </div>

              {/* Price Breakdown */}
              <div className="p-3 bg-gray-50 rounded-2xl space-y-1 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Items Subtotal</span>
                  <span className="font-semibold text-gray-800">{selectedOrderDetails.itemsSubtotal.toLocaleString()} RWF</span>
                </div>
                <div className="flex justify-between text-gray-500">
                  <span>Rider Delivery Fee</span>
                  <span className="font-semibold text-gray-800">{selectedOrderDetails.deliveryFee.toLocaleString()} RWF</span>
                </div>
                <div className="flex justify-between font-extrabold text-gray-900 text-sm pt-1 border-t border-gray-200">
                  <span>Total Order Amount</span>
                  <span className="text-[#00A896]">{selectedOrderDetails.totalPrice.toLocaleString()} RWF</span>
                </div>
              </div>
            </div>

            {/* Clickable Payment Proof Box */}
            <div className="p-3.5 rounded-2xl border border-amber-200 bg-amber-50/50 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-amber-800 uppercase text-[10px] tracking-wider">MoMo Payment Proof</span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  selectedOrderDetails.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                }`}>
                  {selectedOrderDetails.paymentStatus}
                </span>
              </div>

              {selectedOrderDetails.paymentProofUrl ? (
                <div className="flex items-center justify-between bg-white p-2.5 rounded-xl border border-amber-100">
                  <div className="flex items-center space-x-2">
                    <div
                      onClick={async () => {
                        const signedUrl = await getSignedProofUrl(selectedOrderDetails.paymentProofUrl!);
                        setPreviewProofModalUrl(signedUrl);
                      }}
                      className="w-10 h-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center cursor-pointer text-amber-700"
                    >
                      <Eye className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-gray-900">Customer Proof Screenshot</div>
                      <div className="text-[10px] text-gray-400">Tap to inspect signed receipt image</div>
                    </div>
                  </div>

                  <button
                    onClick={async () => {
                      const signedUrl = await getSignedProofUrl(selectedOrderDetails.paymentProofUrl!);
                      setPreviewProofModalUrl(signedUrl);
                    }}
                    className="px-2.5 py-1 bg-amber-100 hover:bg-amber-200 text-amber-800 text-[11px] font-bold rounded-lg cursor-pointer"
                  >
                    View Proof
                  </button>
                </div>
              ) : (
                <p className="text-xs text-gray-500 italic">No payment proof uploaded yet by client.</p>
              )}

              {/* Action buttons to verify or reject payment */}
              {selectedOrderDetails.paymentStatus !== 'Paid' && (
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      markOrderPaid(selectedOrderDetails.id);
                      setSelectedOrderDetails({ ...selectedOrderDetails, paymentStatus: 'Paid' });
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center space-x-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verify &amp; Mark Paid</span>
                  </button>
                  {selectedOrderDetails.paymentStatus === 'Pending verification' && (
                    <button
                      onClick={() => {
                        rejectPaymentProof(selectedOrderDetails.id);
                        setSelectedOrderDetails({ ...selectedOrderDetails, paymentStatus: 'Not paid' });
                      }}
                      className="py-2 px-3 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                </div>
              )}
            </div>

            <OrderStatusTimeline orderId={selectedOrderDetails.id} />

            {/* Order Action Buttons: Advance, Complete, Cancel */}
            <div className="space-y-2 pt-2 border-t border-gray-100">
              <div className="text-xs font-bold text-gray-700">Order Actions</div>
              <div className="flex flex-wrap gap-2">
                {selectedOrderDetails.status === 'Received' && (
                  <button
                    onClick={() => {
                      updateOrderStatus(selectedOrderDetails.id, 'Accepted');
                      setSelectedOrderDetails({ ...selectedOrderDetails, status: 'Accepted' });
                    }}
                    className="flex-1 py-2.5 px-3 bg-[#00A896] hover:bg-[#008B7A] text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Accept Order
                  </button>
                )}

                {(selectedOrderDetails.status === 'Accepted' || selectedOrderDetails.status === 'Received') && (
                  <button
                    onClick={() => {
                      updateOrderStatus(selectedOrderDetails.id, 'Preparing');
                      setSelectedOrderDetails({ ...selectedOrderDetails, status: 'Preparing' });
                    }}
                    className="flex-1 py-2.5 px-3 bg-[#00A896] hover:bg-[#008B7A] text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Start Preparing
                  </button>
                )}

                {selectedOrderDetails.status === 'Preparing' && (
                  <button
                    onClick={() => {
                      updateOrderStatus(selectedOrderDetails.id, 'Rider assigned');
                      setSelectedOrderDetails({ ...selectedOrderDetails, status: 'Rider assigned' });
                    }}
                    className="flex-1 py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Handover to Rider
                  </button>
                )}

                {selectedOrderDetails.status !== 'Delivered' && selectedOrderDetails.status !== 'Cancelled' && (
                  <button
                    onClick={() => {
                      updateOrderStatus(selectedOrderDetails.id, 'Delivered');
                      setSelectedOrderDetails({ ...selectedOrderDetails, status: 'Delivered', paymentStatus: 'Paid' });
                      showToast(`Order ${selectedOrderDetails.orderNumber} successfully completed!`, 'success');
                    }}
                    className="flex-1 py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl cursor-pointer flex items-center justify-center space-x-1"
                  >
                    <Check className="w-4 h-4" />
                    <span>Complete Order (Delivered)</span>
                  </button>
                )}

                {selectedOrderDetails.status !== 'Cancelled' && selectedOrderDetails.status !== 'Delivered' && (
                  <button
                    onClick={() => {
                      if (window.confirm('Cancel this order?')) {
                        cancelOrder(selectedOrderDetails.id);
                        setSelectedOrderDetails({ ...selectedOrderDetails, status: 'Cancelled' });
                      }
                    }}
                    className="py-2.5 px-3 bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-bold rounded-xl cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>

          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: CLICKABLE PAYMENT PROOF ENLARGED PREVIEW
         ======================================================== */}
      {previewProofModalUrl && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setPreviewProofModalUrl(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-4 sm:p-5 space-y-3 shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div>
                <h4 className="text-sm font-bold text-gray-900">MoMo Payment Receipt Screenshot</h4>
                <p className="text-[11px] text-gray-500">Verified Mobile Money transfer proof</p>
              </div>
              <button
                onClick={() => setPreviewProofModalUrl(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-gray-200 bg-black/5 flex items-center justify-center max-h-[60vh]">
              <img
                src={previewProofModalUrl}
                alt="Payment Proof"
                className="w-full h-auto object-contain max-h-[60vh]"
              />
            </div>

            <div className="p-3 bg-[#E6F7F5] rounded-2xl text-xs space-y-1">
              <div className="flex justify-between font-bold text-gray-800">
                <span>Payment Mode:</span>
                <span className="text-[#00A896]">MTN MoMo Rwanda</span>
              </div>
              <div className="flex justify-between text-gray-600 text-[11px]">
                <span>Status:</span>
                <span className="font-semibold text-emerald-700">Transaction Confirmed</span>
              </div>
            </div>

            <button
              onClick={() => setPreviewProofModalUrl(null)}
              className="w-full py-2.5 bg-[#00A896] text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          SELLER MOBILE BOTTOM NAVIGATION BAR (FIXED BOTTOM DOCK)
          Mirrors the client bottom navigation experience for phone sellers.
         ======================================================== */}
      <nav aria-label="Seller Navigation" className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-2 py-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="flex items-center justify-around max-w-md mx-auto">
          {/* Overview */}
          <button
            onClick={() => {
              setActiveTab('overview');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 transition-transform ${activeTab === 'overview' ? 'scale-110 text-[#056B4E]' : ''}`} />
            <span className="text-[10px] mt-1 tracking-tight">Overview</span>
          </button>

          {/* Products */}
          <button
            onClick={() => {
              setActiveTab('products');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer relative ${
              activeTab === 'products'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 transition-transform ${activeTab === 'products' ? 'scale-110 text-[#056B4E]' : ''}`} />
              <span className="absolute -top-1 -right-2 bg-emerald-100 text-[#056B4E] text-[9px] font-bold px-1 rounded-full border border-emerald-200">
                {sellerProducts.length}
              </span>
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Products</span>
          </button>

          {/* Orders */}
          <button
            onClick={() => {
              setActiveTab('orders');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer relative ${
              activeTab === 'orders'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <Clock className={`w-5 h-5 transition-transform ${activeTab === 'orders' ? 'scale-110 text-[#056B4E]' : ''}`} />
              {pendingOrders.length > 0 && (
                <span className="absolute -top-1.5 -right-2.5 bg-[#F06522] text-white text-[9px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center animate-pulse">
                  {pendingOrders.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Orders</span>
          </button>

          {/* Wholesale */}
          <button
            onClick={() => {
              setActiveTab('wholesale');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'wholesale'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <CreditCard className={`w-5 h-5 transition-transform ${activeTab === 'wholesale' ? 'scale-110 text-[#056B4E]' : ''}`} />
            <span className="text-[10px] mt-1 tracking-tight">Wholesale</span>
          </button>

          {/* Settings */}
          <button
            onClick={() => {
              setActiveTab('settings');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all cursor-pointer ${
              activeTab === 'settings'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Settings className={`w-5 h-5 transition-transform ${activeTab === 'settings' ? 'scale-110 text-[#056B4E]' : ''}`} />
            <span className="text-[10px] mt-1 tracking-tight">Settings</span>
          </button>
        </div>
      </nav>

    </div>
  );
};
