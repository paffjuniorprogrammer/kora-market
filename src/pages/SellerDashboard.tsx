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
  Camera,
  LogOut,
  RotateCcw,
} from 'lucide-react';
import type { Product, Order, ProductVariant } from '../types';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { getSignedProofUrl } from '../lib/supabase';
import { ShopImage } from '../components/ShopImage';

const parseVariationAttributes = (value: string) => value.split('\n').map((line) => {
  const separator = line.indexOf(':');
  if (separator < 1) return null;
  const name = line.slice(0, separator).trim();
  const options = [...new Set(line.slice(separator + 1).split(',').map((option) => option.trim()).filter(Boolean))];
  return name && options.length ? { name, options } : null;
}).filter((attribute): attribute is { name: string; options: string[] } => Boolean(attribute));

const buildVariationRows = (attributes: { name: string; options: string[] }[], existing: ProductVariant[], price: number, stock: number): ProductVariant[] => {
  if (!attributes.length) return [];
  let combinations: Record<string, string>[] = [{}];
  for (const attribute of attributes) {
    combinations = combinations.flatMap((combination) => attribute.options.map((option) => ({ ...combination, [attribute.name]: option })));
    if (combinations.length > 200) throw new Error('A product can have at most 200 variation combinations. Reduce the number of options.');
  }
  return combinations.map((combination) => {
    const previous = existing.find((variant) => JSON.stringify(variant.attributes) === JSON.stringify(combination));
    return previous || { attributes: combination, price, stock, isAvailable: true, sku: '' };
  });
};

const imageFileToDataUrl = (file: File) => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Image could not be read.'));
  reader.onerror = () => reject(new Error('Image could not be read.'));
  reader.readAsDataURL(file);
});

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
    logoutUser,
    orderAlertsEnabled,
    toggleOrderAlerts
  } = useMarketplace();

  // Active dashboard tab
  const [activeTab, setActiveTab] = useState<'overview' | 'products' | 'orders' | 'wholesale' | 'settings'>('overview');
  const [liveTime, setLiveTime] = useState<string>('');
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);
  const [confirmCancelOrder, setConfirmCancelOrder] = useState<Order | null>(null);

  // Live Rwanda clock
  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleString('en-GB', {
          timeZone: 'Africa/Kigali',
          weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit'
        })
      );
    };
    updateClock();
    const timer = setInterval(updateClock, 30000);
    return () => clearInterval(timer);
  }, []);

  // Device file upload refs
  const prodImageInputRef = useRef<HTMLInputElement>(null);
  const prodGalleryInputRef = useRef<HTMLInputElement>(null);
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
      label: 'Weight (kg & g)',
      units: ['1 kg', '500 g', '250 g', '2 kg', '5 kg bag', '10 kg bag', '25 kg sack', '50 kg sack']
    },
    {
      id: 'volume',
      label: 'Liquid & volume (L & ml)',
      units: ['1 Liter', '500 ml', '250 ml', '2 Liters', '3 Liters', '5 Liters', '20 Liters']
    },
    {
      id: 'count',
      label: 'Pieces & counts',
      units: ['1 piece', '2 pieces', '3 pieces', '6 pieces (half dozen)', '12 pieces (1 dozen)', '1 pair']
    },
    {
      id: 'packaging',
      label: 'Packaging & bunches',
      units: ['1 bunch', '1 woven basket', '1 carton / box', '1 tray (30 eggs)', '1 crate', '1 packet']
    },
    {
      id: 'custom',
      label: 'Custom unit',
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
  const [prodSizes, setProdSizes] = useState('');
  const [prodColors, setProdColors] = useState('');
  const [prodVariationAttributes, setProdVariationAttributes] = useState('');
  const [prodVariants, setProdVariants] = useState<ProductVariant[]>([]);
  const [prodGalleryImages, setProdGalleryImages] = useState<string[]>([]);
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
  const [settingsImagePreview, setSettingsImagePreview] = useState<{ src: string; title: string } | null>(null);

  const hasUnsavedSettings = Boolean(
    currentShop && (
      settingsBannerImage !== (currentShop.bannerImage || '') ||
      settingsLogoImage !== (currentShop.image || '') ||
      settingsOpenTime !== (currentShop.openTime || '07:00') ||
      settingsCloseTime !== (currentShop.closeTime || '21:00') ||
      settingsIsOpen !== (currentShop.isOpen ?? true) ||
      settingsMomoCode !== (currentShop.momoCode || '') ||
      settingsMomoName !== (currentShop.momoName || '') ||
      settingsMomoPhone !== (currentShop.momoPhone || '') ||
      settingsTagline !== (currentShop.tagline || '')
    )
  );

  const handleResetSettings = () => {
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
  };

  const configuredImagesCount = [settingsBannerImage.trim(), settingsLogoImage.trim()].filter(Boolean).length;
  const configuredMomoCount = [settingsMomoCode.trim(), settingsMomoName.trim()].filter(Boolean).length;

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
      const variationAttributes = parseVariationAttributes(prodVariationAttributes);
      if (variationAttributes.length && !prodVariants.length) {
        throw new Error('Add at least one valid product variation combination before saving.');
      }
      const productData = {
        name: prodName,
        category: prodCategory,
        unit: prodUnit,
        purchasePrice: Number(prodPurchasePrice),
        price: Number(prodSellingPrice),
        stock: variationAttributes.length
          ? prodVariants.reduce((total, variant) => total + variant.stock, 0)
          : Number(prodStock),
        discount: prodDiscount.trim().replace(/%$/, '') || undefined,
        sizes: prodSizes.split(',').map((value) => value.trim()).filter(Boolean),
        colors: prodColors.split(',').map((value) => value.trim()).filter(Boolean),
        variants: variationAttributes.length ? prodVariants : [],
        images: prodGalleryImages,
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
    } catch (error) {
      if (error instanceof Error) showToast(error.message, 'error');
      return;
    }

    // Reset Form
    setProdName('');
    setProdPurchasePrice('1000');
    setProdSellingPrice('1500');
    setProdStock('50');
    setProdDiscount('');
    setProdSizes('');
    setProdColors('');
    setProdVariationAttributes('');
    setProdVariants([]);
    setProdGalleryImages([]);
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
    setProdDiscount(prod.discount?.replace(/%$/, '') || '');
    setProdSizes((prod.sizes || []).join(', '));
    setProdColors((prod.colors || []).join(', '));
    const variants = prod.variants || [];
    const attributeMap = new Map<string, Set<string>>();
    variants.forEach((variant) => Object.entries(variant.attributes).forEach(([name, option]) => {
      const options = attributeMap.get(name) || new Set<string>();
      options.add(option);
      attributeMap.set(name, options);
    }));
    setProdVariationAttributes([...attributeMap].map(([name, options]) => `${name}: ${[...options].join(', ')}`).join('\n'));
    setProdVariants(variants);
    setProdGalleryImages(prod.images || []);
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
        <h1 className="text-xl font-bold text-gray-900">Shop data is not available</h1>
        <p className="mt-2 text-sm text-gray-600">
          Your approved shop could not be loaded. Refresh the page or contact support.
        </p>
        <button
          onClick={() => setCurrentPage('home')}
          className="mt-5 px-4 py-2 rounded-xl bg-[#056B4E] text-white font-bold"
        >
          Return to marketplace
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24">
      
      {/* ========================================================
          TOP MERCHANT CONTROL BAR
         ======================================================== */}
      <header className="sticky top-2 z-30 mb-5 rounded-xl border border-slate-200/90 bg-white/95 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md sm:top-3 sm:mb-6">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-16 sm:px-4">
          {/* Left: Shop Identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100 sm:h-10 sm:w-10">
              <ShopImage
                src={currentShop.image}
                name={currentShop.name}
                className="h-full w-full object-cover"
                compact
              />
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-[15px]">
                  {currentShop.name}
                </h1>
                <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${
                  settingsIsOpen
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-rose-200 bg-rose-50 text-rose-700'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${settingsIsOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                  {settingsIsOpen ? 'Open' : 'Closed'}
                </span>
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] font-medium text-slate-500">
                <span>Merchant Workspace</span>
                {currentShop.location && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">/</span>
                    <span className="truncate">{currentShop.location}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right: Time, Quick Links, Notifications & Account */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Subtle inline clock */}
            <div className="hidden items-center gap-1.5 pr-1 text-[11px] font-medium text-slate-500 tabular-nums lg:flex">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>{liveTime}</span>
              <span className="text-slate-400">CAT</span>
            </div>

            <span className="hidden h-5 w-px bg-slate-200 lg:block" aria-hidden="true" />

            <button
              type="button"
              onClick={() => void toggleOrderAlerts()}
              title={orderAlertsEnabled ? 'Turn off new order sound alerts' : 'Turn on new order sound alerts'}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer ${orderAlertsEnabled ? 'border-emerald-200 bg-emerald-50 text-[#056B4E]' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}
            >
              <Bell className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{orderAlertsEnabled ? 'Sound on' : 'Order sound'}</span>
            </button>

            {/* View Storefront */}
            <button
              type="button"
              onClick={() => navigateToShop(currentShop.id)}
              aria-label="Open shop storefront"
              title="Preview shop in customer mode"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#056B4E]/25 bg-emerald-50/70 px-2.5 text-xs font-semibold text-[#056B4E] transition hover:border-[#056B4E]/40 hover:bg-emerald-100/70 cursor-pointer sm:px-3"
            >
              <Eye className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">Storefront</span>
            </button>

            {/* Return to Marketplace */}
            <button
              type="button"
              onClick={() => setCurrentPage('home')}
              aria-label="Open customer marketplace"
              title="Switch to Customer Marketplace"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer sm:px-3"
            >
              <ShoppingBag className="h-3.5 w-3.5 shrink-0 text-slate-500" />
              <span className="hidden sm:inline">Marketplace</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                aria-label="Shop notifications"
                title="Shop Notifications"
                className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F06522] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {/* Notification Popover */}
              {showNotifications && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-[1px] sm:bg-transparent sm:backdrop-blur-none"
                    onClick={() => setShowNotifications(false)}
                  />
                  <div
                    className="fixed inset-x-3 top-20 z-50 flex max-h-[80vh] w-auto flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xl animate-in fade-in zoom-in-95 duration-150 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex shrink-0 items-center justify-between border-b border-slate-100 pb-2.5">
                      <div className="flex items-center gap-1.5">
                        <Bell className="h-4 w-4 text-[#056B4E]" />
                        <h3 className="text-xs font-bold text-slate-900">Notifications ({notifications.length})</h3>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={markAllNotificationsRead}
                          className="cursor-pointer text-[11px] font-semibold text-[#056B4E] hover:underline"
                        >
                          Mark read
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowNotifications(false)}
                          className="cursor-pointer rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    </div>

                    <div className="max-h-72 flex-1 space-y-1.5 overflow-y-auto pt-2 sm:max-h-80">
                      {notifications.length === 0 ? (
                        <div className="py-6 text-center text-xs text-slate-400">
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
                            className={`cursor-pointer space-y-1 rounded-xl p-2.5 text-xs transition-colors ${
                              notif.read
                                ? 'bg-white opacity-80 hover:bg-slate-50'
                                : 'border border-emerald-200/70 bg-emerald-50/50 hover:bg-emerald-50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">{notif.title}</span>
                              <span className="shrink-0 text-[10px] text-slate-400">{notif.timestamp}</span>
                            </div>
                            <p className="text-[11px] leading-snug text-slate-600">{notif.message}</p>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>

            <span className="h-5 w-px bg-slate-200" aria-hidden="true" />

            {/* User & Sign Out (avoids repeating the same shop name & avatar) */}
            {currentUser?.name && currentUser.name.trim().toLowerCase() !== currentShop.name.trim().toLowerCase() && (
              <div className="hidden items-center gap-2 pr-1 md:flex">
                <div className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-[10px] font-bold text-[#056B4E]">
                  {currentUser.avatar ? (
                    <img src={currentUser.avatar} alt={currentUser.name} className="h-full w-full object-cover" />
                  ) : (
                    currentUser.name.slice(0, 1).toUpperCase()
                  )}
                </div>
                <span className="max-w-[110px] truncate text-xs font-semibold text-slate-700">
                  {currentUser.name}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={logoutUser}
              aria-label="Sign out of merchant portal"
              title="Sign out"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-2 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer sm:px-2.5"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="hidden md:inline">Sign out</span>
            </button>
          </div>
        </div>
      </header>


      <div className="grid grid-cols-1 gap-6 items-start lg:grid-cols-12">
        {/* Main Dashboard Content */}
        <div className="lg:col-span-12 space-y-6">
          
          {/* ========================================================
              TAB 1: OVERVIEW (COMPACT METRICS, RECENT 3 DELIVERIES)
             ======================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-4 sm:space-y-6 animate-in fade-in duration-150">
              
              {/* Header Title */}
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#056B4E] rounded-full"></span>
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight">
                    Store Financial Overview & Performance
                  </h2>
                </div>
              </div>

              {/* 4 Financial Stat Cards (2x2 on mobile, 4 columns on desktop for minimal vertical scrolling) */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
                
                {/* 1. All amount of completed shop orders */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Completed Sales</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-emerald-50 text-[#056B4E] flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-bold text-gray-900 leading-tight">
                    {completedSalesAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    {completedOrders.length} completed orders
                  </p>
                </div>

                {/* 2. Amount added as rider amount who completed their orders */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Rider Delivery Total</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                      <Bike className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-bold text-blue-700 leading-tight">
                    {completedRiderDeliveryAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    Motorcycle dispatch fees
                  </p>
                </div>

                {/* 3. Platform Commission */}
                <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1 hover:shadow-md transition-shadow">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 truncate">Platform Fee</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                      <Percent className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-bold text-purple-700 leading-tight">
                    {platformCommissionAmount.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 truncate">
                    {commissionRatePercent}% category rate
                  </p>
                </div>

                {/* 4. Net Shop Payout Amount */}
                <div className="bg-gradient-to-br from-[#056B4E] to-[#028090] p-3 sm:p-4 rounded-2xl sm:rounded-2xl text-white shadow-md space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-teal-100 truncate">Net Shop Earnings</span>
                    <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-white/20 text-white flex items-center justify-center shrink-0">
                      <DollarSign className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>
                  </div>
                  <div className="text-base sm:text-2xl font-bold text-white leading-tight">
                    {netShopEarnings.toLocaleString()} RWF
                  </div>
                  <p className="text-[10px] sm:text-[11px] text-teal-100 truncate">
                    MoMo settlement balance
                  </p>
                </div>
              </div>

              {/* Pending Orders Notice Alert */}
              {pendingOrders.length > 0 && (
                <div className="bg-[#FFF8F4] border border-[#F06522]/30 rounded-2xl sm:rounded-2xl p-3.5 sm:p-5 space-y-2.5">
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
              <div className="bg-white rounded-2xl sm:rounded-2xl p-4 sm:p-6 border border-gray-100 shadow-xs space-y-3.5">
                <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                  <div className="flex items-center space-x-2">
                    <PackageCheck className="w-4 h-4 text-[#056B4E]" />
                    <h3 className="text-xs sm:text-base font-bold text-gray-900">
                      Recent Completed Orders History ({recentCompletedOrders.length})
                    </h3>
                  </div>
                  <span className="text-[11px] text-gray-400">Completed deliveries</span>
                </div>

                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#03523B] text-white uppercase text-[10px] font-bold tracking-wider">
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
                              className="text-[#056B4E] hover:underline font-bold cursor-pointer"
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
                    <span className="w-1.5 h-5 sm:h-6 bg-[#056B4E] rounded-full"></span>
                    <h2 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight">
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
                    setProdSizes('');
                    setProdColors('');
                    setProdVariationAttributes('');
                    setProdVariants([]);
                    setProdGalleryImages([]);
                    setProdUnit('1 kg');
                    setMeasurementCategory('weight');
                    setShowAddProductModal(true);
                  }}
                  className="bg-[#056B4E] hover:bg-[#03523B] text-white font-bold py-2.5 px-4 rounded-2xl text-xs transition-all shadow-md flex items-center justify-center space-x-1.5 cursor-pointer active:scale-95 shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add New Product</span>
                </button>
              </div>

              {/* Filter & Search Bar with Category Selector Pills */}
              <div className="bg-white p-3 sm:p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-2.5">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search product by name, measurement, category..."
                    className="w-full pl-9 pr-3.5 py-2 bg-gray-50 border border-gray-200 rounded-2xl text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white"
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
                            ? 'bg-[#056B4E] text-white shadow-xs'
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
              <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#03523B] text-white uppercase text-[10px] font-bold tracking-wider">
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
                              <span className="font-extrabold text-[#056B4E] text-sm">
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
                                {prod.status === 'Enabled' ? 'Enabled' : 'Disabled'}
                              </button>
                            </td>

                            {/* Action Buttons: Edit, Delete */}
                            <td className="py-3 px-3 sm:px-4 text-right whitespace-nowrap">
                              <div className="flex items-center justify-end space-x-1">
                                <button
                                  onClick={() => handleOpenEditProduct(prod)}
                                  className="p-1.5 rounded-xl text-gray-500 hover:text-[#056B4E] hover:bg-[#EAF8F2] transition-colors cursor-pointer"
                                  title="Edit Product, Measurement Unit, Price, Discount, Stock"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setProductToDelete(prod)}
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
                  <span className="w-1.5 h-5 sm:h-6 bg-[#056B4E] rounded-full"></span>
                  <h2 className="text-lg sm:text-2xl font-bold text-gray-900 tracking-tight">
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
                      ? 'bg-[#056B4E] text-white shadow-xs'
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
              <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#03523B] text-white uppercase text-[10px] font-bold tracking-wider">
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
                          className="hover:bg-[#EAF8F2]/30 transition-colors cursor-pointer"
                        >
                          <td className="py-3 px-3 sm:px-4 font-bold text-gray-900">{ord.orderNumber}</td>
                          <td className="py-3 px-3">
                            <div className="font-bold text-gray-900">{ord.customerName}</div>
                            <div className="text-[10px] text-gray-400 line-clamp-1 max-w-[120px] sm:max-w-none">{ord.deliveryAddress}</div>
                          </td>
                          <td className="py-3 px-3">{ord.items.length} items</td>
                          <td className="py-3 px-3 font-extrabold text-[#056B4E]">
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
                              className="text-[#056B4E] hover:underline font-bold"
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
            <div className="bg-white rounded-2xl sm:rounded-2xl p-4 sm:p-7 border border-gray-100 shadow-sm space-y-5 sm:space-y-6 animate-in fade-in duration-150">
              <div className="flex items-center justify-between pb-3 border-b border-gray-100">
                <h2 className="text-base sm:text-lg font-bold text-[#13221C]">
                  Wholesale Customer Accounts
                </h2>
                <button
                  onClick={() => showToast('New wholesale customer registration form opened', 'info')}
                  className="bg-[#056B4E] hover:bg-[#03523B] text-white px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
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
                        className="bg-[#056B4E] hover:bg-[#03523B] text-white px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer"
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
            <div className="space-y-4 sm:space-y-5 animate-in fade-in duration-150">
              {/* Settings Page Header */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#056B4E]">
                      <Settings className="h-3.5 w-3.5" />
                      Store configuration
                    </span>
                    {hasUnsavedSettings && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Unsaved changes
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    Shop settings
                  </h2>
                  <p className="max-w-2xl text-xs leading-relaxed text-slate-500">
                    Manage storefront images, opening hours, and MTN MoMo payment details in organized tables.
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-bold">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      settingsIsOpen ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                    }`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${settingsIsOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                      {settingsIsOpen ? 'Open' : 'Paused'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                      <Clock className="h-3 w-3 text-[#056B4E]" />
                      {settingsOpenTime} – {settingsCloseTime}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      configuredImagesCount === 2 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                    }`}>
                      Images: {configuredImagesCount}/2
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      configuredMomoCount === 2 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                    }`}>
                      MoMo: {configuredMomoCount === 2 ? 'Ready' : 'Setup needed'}
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {hasUnsavedSettings && (
                    <button
                      type="button"
                      onClick={handleResetSettings}
                      disabled={isSavingSettings}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                  <button
                    type="submit"
                    form="seller-shop-settings"
                    disabled={isSavingSettings}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#056B4E] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#03523B] cursor-pointer active:scale-95 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{isSavingSettings ? 'Saving…' : 'Save changes'}</span>
                  </button>
                </div>
              </div>

              <form id="seller-shop-settings" onSubmit={handleSaveSettings} className="space-y-4 sm:space-y-5">
                {/* Hidden native file inputs */}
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
                    e.target.value = '';
                  }}
                  className="hidden"
                />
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
                    e.target.value = '';
                  }}
                  className="hidden"
                />

                {/* Table 1: Storefront Images (Compact Thumbnails) */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#056B4E]">
                        <Store className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Storefront images</h3>
                        <p className="text-[11px] text-slate-500">Upload from your device or paste an image link. Click a thumbnail to preview full size.</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {configuredImagesCount} / 2 configured
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="px-4 py-2.5">Image asset</th>
                          <th className="px-3 py-2.5">Preview</th>
                          <th className="px-3 py-2.5">Image URL / source</th>
                          <th className="px-3 py-2.5 text-center">Status</th>
                          <th className="px-4 py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {/* Banner Row */}
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">Banner cover photo</div>
                            <div className="text-[10px] text-slate-500">Wide header · 16:5 ratio recommended</div>
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (settingsBannerImage.trim()) {
                                  setSettingsImagePreview({
                                    src: settingsBannerImage,
                                    title: `${currentShop?.name || 'Shop'} — Banner Cover Photo`
                                  });
                                }
                              }}
                              disabled={!settingsBannerImage.trim()}
                              className="group relative block h-10 w-20 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition hover:ring-2 hover:ring-[#056B4E]/40 disabled:cursor-default disabled:hover:ring-0 cursor-pointer"
                              title={settingsBannerImage.trim() ? 'Click to preview full banner' : 'No banner uploaded yet'}
                            >
                              <ShopImage
                                src={settingsBannerImage}
                                name={`${currentShop?.name || 'Shop'} banner`}
                                className="h-full w-full object-cover"
                                compact
                              />
                              {settingsBannerImage.trim() && (
                                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/35 group-hover:opacity-100">
                                  <Eye className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={settingsBannerImage}
                              onChange={(e) => setSettingsBannerImage(e.target.value)}
                              placeholder="Paste banner image URL (https://...)"
                              className="w-full min-w-[210px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsBannerImage.trim()
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${settingsBannerImage.trim() ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                              {settingsBannerImage.trim() ? 'Set' : 'Missing'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => bannerImageInputRef.current?.click()}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#056B4E]/25 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#056B4E] transition hover:bg-emerald-100 cursor-pointer"
                              >
                                <Camera className="h-3.5 w-3.5" />
                                Upload
                              </button>
                              {settingsBannerImage.trim() && (
                                <button
                                  type="button"
                                  onClick={() => setSettingsBannerImage('')}
                                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100 cursor-pointer"
                                  title="Clear banner image"
                                  aria-label="Clear banner image"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>

                        {/* Logo Row */}
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3">
                            <div className="font-bold text-slate-900">Shop logo / front photo</div>
                            <div className="text-[10px] text-slate-500">Square thumbnail · 1:1 ratio recommended</div>
                          </td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => {
                                if (settingsLogoImage.trim()) {
                                  setSettingsImagePreview({
                                    src: settingsLogoImage,
                                    title: `${currentShop?.name || 'Shop'} — Logo / Front Photo`
                                  });
                                }
                              }}
                              disabled={!settingsLogoImage.trim()}
                              className="group relative block h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-50 transition hover:ring-2 hover:ring-[#056B4E]/40 disabled:cursor-default disabled:hover:ring-0 cursor-pointer"
                              title={settingsLogoImage.trim() ? 'Click to preview full logo' : 'No logo uploaded yet'}
                            >
                              <ShopImage
                                src={settingsLogoImage}
                                name={`${currentShop?.name || 'Shop'} logo`}
                                className="h-full w-full object-cover"
                                compact
                              />
                              {settingsLogoImage.trim() && (
                                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/0 text-white opacity-0 transition group-hover:bg-slate-900/35 group-hover:opacity-100">
                                  <Eye className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </button>
                          </td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={settingsLogoImage}
                              onChange={(e) => setSettingsLogoImage(e.target.value)}
                              placeholder="Paste logo image URL (https://...)"
                              className="w-full min-w-[210px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsLogoImage.trim()
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${settingsLogoImage.trim() ? 'bg-emerald-500' : 'bg-amber-500'}`} />
                              {settingsLogoImage.trim() ? 'Set' : 'Missing'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => logoImageInputRef.current?.click()}
                                className="inline-flex items-center gap-1 rounded-lg border border-[#056B4E]/25 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-[#056B4E] transition hover:bg-emerald-100 cursor-pointer"
                              >
                                <Camera className="h-3.5 w-3.5" />
                                Upload
                              </button>
                              {settingsLogoImage.trim() && (
                                <button
                                  type="button"
                                  onClick={() => setSettingsLogoImage('')}
                                  className="inline-flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 p-1.5 text-rose-600 transition hover:bg-rose-100 cursor-pointer"
                                  title="Clear logo image"
                                  aria-label="Clear logo image"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Table 2: Store Profile & Operating Hours */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#056B4E]">
                        <Clock className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Store hours & profile</h3>
                        <p className="text-[11px] text-slate-500">Controls when customers can place orders and how your shop is introduced.</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      Hours: {settingsOpenTime} – {settingsCloseTime}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="w-52 px-4 py-2.5">Setting</th>
                          <th className="px-3 py-2.5">Purpose</th>
                          <th className="w-72 px-3 py-2.5">Value / control</th>
                          <th className="w-28 px-4 py-2.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Shop headline / tagline</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Short slogan displayed on your storefront card</td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={settingsTagline}
                              onChange={(e) => setSettingsTagline(e.target.value)}
                              placeholder="e.g. Fresh products, better life"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsTagline.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {settingsTagline.trim() ? 'Set' : 'Optional'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Opening hour</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Time your shop opens for daily orders</td>
                          <td className="px-3 py-3">
                            <input
                              type="time"
                              value={settingsOpenTime}
                              onChange={(e) => setSettingsOpenTime(e.target.value)}
                              className="w-full max-w-[160px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                              {settingsOpenTime || '--:--'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Closing hour</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Time your shop stops accepting daily orders</td>
                          <td className="px-3 py-3">
                            <input
                              type="time"
                              value={settingsCloseTime}
                              onChange={(e) => setSettingsCloseTime(e.target.value)}
                              className="w-full max-w-[160px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-slate-700">
                              {settingsCloseTime || '--:--'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Immediate store state</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Manually pause or reopen orders at any time</td>
                          <td className="px-3 py-3">
                            <button
                              type="button"
                              onClick={() => setSettingsIsOpen(!settingsIsOpen)}
                              className={`inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition cursor-pointer ${
                                settingsIsOpen
                                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                  : 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                              }`}
                            >
                              <span className={`h-2 w-2 rounded-full ${settingsIsOpen ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                              <span>{settingsIsOpen ? 'Accepting orders (Open)' : 'Temporarily paused (Closed)'}</span>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsIsOpen ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                            }`}>
                              {settingsIsOpen ? 'Live' : 'Paused'}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Table 3: MTN MoMo Pay Settings */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-orange-50 text-[#F06522]">
                        <CreditCard className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">MTN MoMo Pay merchant details</h3>
                        <p className="text-[11px] text-slate-500">Shown to customers at checkout so payments go directly to your shop account.</p>
                      </div>
                    </div>
                    <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                      configuredMomoCount === 2 ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {configuredMomoCount === 2 ? 'Ready for payments' : 'Complete required fields'}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="w-52 px-4 py-2.5">Payment field</th>
                          <th className="px-3 py-2.5">Purpose</th>
                          <th className="w-72 px-3 py-2.5">Value / edit</th>
                          <th className="w-28 px-4 py-2.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">MoMo Pay code</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Code customers dial to complete checkout</td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={settingsMomoCode}
                              onChange={(e) => setSettingsMomoCode(e.target.value)}
                              placeholder="MoMo Pay code"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs font-extrabold text-[#056B4E] focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsMomoCode.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {settingsMomoCode.trim() ? 'Configured' : 'Required'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Account name on MoMo</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Registered merchant name customers verify</td>
                          <td className="px-3 py-3">
                            <input
                              type="text"
                              value={settingsMomoName}
                              onChange={(e) => setSettingsMomoName(e.target.value)}
                              placeholder="Registered merchant account name"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsMomoName.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {settingsMomoName.trim() ? 'Configured' : 'Required'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Notification phone (SMS)</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Phone receiving payment confirmation alerts</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                              <input
                                type="tel"
                                value={settingsMomoPhone}
                                onChange={(e) => setSettingsMomoPhone(e.target.value)}
                                placeholder="+250 788 123 456"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-semibold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              settingsMomoPhone.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {settingsMomoPhone.trim() ? 'Set' : 'Optional'}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Save Footer Bar */}
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="text-xs text-slate-500">
                    {hasUnsavedSettings ? (
                      <span className="font-semibold text-amber-700">You have unsaved changes. Save to update your live storefront.</span>
                    ) : (
                      <span>All shop settings are saved and synced with your storefront.</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {hasUnsavedSettings && (
                      <button
                        type="button"
                        onClick={handleResetSettings}
                        disabled={isSavingSettings}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Discard
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSavingSettings}
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#056B4E] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#03523B] cursor-pointer active:scale-95 disabled:cursor-wait disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" />
                      <span>{isSavingSettings ? 'Saving…' : 'Save shop settings'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Lightweight Image Preview Modal */}
              {settingsImagePreview && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs animate-in fade-in duration-150"
                  onClick={() => setSettingsImagePreview(null)}
                >
                  <div
                    className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl border border-slate-200"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <span className="text-sm font-bold text-slate-900">{settingsImagePreview.title}</span>
                      <button
                        type="button"
                        onClick={() => setSettingsImagePreview(null)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                        aria-label="Close image preview"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="flex max-h-[65vh] items-center justify-center bg-slate-100 p-4">
                      <ShopImage
                        src={settingsImagePreview.src}
                        name={settingsImagePreview.title}
                        className="max-h-[58vh] w-auto rounded-xl object-contain shadow-sm"
                      />
                    </div>
                  </div>
                </div>
              )}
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
            className="bg-white rounded-2xl max-w-lg w-full p-4 sm:p-6 space-y-4 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto"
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
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              {/* Product Category */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Product Category *</label>
                <select
                  value={prodCategory}
                  onChange={(e) => setProdCategory(e.target.value as any)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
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
                          ? 'bg-[#056B4E] text-white shadow-xs'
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
                            ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                            : 'bg-white border border-gray-200 text-gray-700 hover:border-[#056B4E]'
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
                      className="flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold text-gray-900"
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
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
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
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold text-[#056B4E]"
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
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                  />
                </div>

                <div>
                  <label className="block font-bold text-gray-700 mb-1">Discount Percentage</label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={prodDiscount}
                    onChange={(e) => setProdDiscount(e.target.value)}
                    placeholder="e.g. 15"
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                  />
                </div>
              </div>

              {/* Product Image: Upload from Device / Camera or URL */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-bold text-gray-700">Product Image *</label>
                  <span className="text-[10px] text-[#056B4E] font-bold">Device Upload & Camera Supported</span>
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
                    className="w-full py-2 px-3 bg-[#EAF8F2] hover:bg-[#D1EFE3] text-[#056B4E] border border-[#056B4E]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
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
                    className="flex-1 px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#056B4E]"
                  />
                  <img
                    src={prodImage || undefined}
                    alt="Preview"
                    className="w-9 h-9 rounded-xl object-cover bg-gray-100 border border-gray-200 shrink-0"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.visibility = 'hidden';
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2 rounded-2xl border border-gray-100 bg-gray-50 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <label className="block font-bold text-gray-800">Product gallery</label>
                    <p className="text-[10px] text-gray-500">Add extra photos customers can browse.</p>
                  </div>
                  <button type="button" onClick={() => prodGalleryInputRef.current?.click()} className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-[11px] font-bold text-gray-700 hover:bg-gray-100">Add photos</button>
                </div>
                <input ref={prodGalleryInputRef} type="file" accept="image/*" multiple className="hidden" onChange={async (event) => {
                  const files = [...(event.target.files || [])];
                  try {
                    const images = await Promise.all(files.map(imageFileToDataUrl));
                    setProdGalleryImages((current) => [...current, ...images].slice(0, 20));
                  }
                  catch (error) { showToast(error instanceof Error ? error.message : 'Could not read selected photos.', 'error'); }
                  event.target.value = '';
                }} />
                {prodGalleryImages.length > 0 && <div className="flex gap-2 overflow-x-auto">{prodGalleryImages.map((source, index) => <div key={`${index}-${source.slice(0, 32)}`} className="relative h-14 w-14 shrink-0"><img src={source} alt={`Gallery image ${index + 1}`} className="h-full w-full rounded-lg border border-gray-200 bg-white object-cover" /><button type="button" aria-label="Remove photo" onClick={() => setProdGalleryImages((images) => images.filter((_, itemIndex) => itemIndex !== index))} className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full bg-white text-rose-600 shadow"><X className="h-3 w-3" /></button></div>)}</div>}
              </div>

              <section className="space-y-3 rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3">
                <div>
                  <h4 className="text-sm font-bold text-gray-900">Product variations <span className="font-medium text-gray-500">(optional)</span></h4>
                  <p className="mt-0.5 text-[10px] text-gray-500">Add one attribute per line, for example: Color: Black, White. Leave empty for a single-price product.</p>
                </div>
                <textarea
                  rows={3}
                  value={prodVariationAttributes}
                  onChange={(event) => {
                    const value = event.target.value;
                    setProdVariationAttributes(value);
                    try { setProdVariants((previous) => buildVariationRows(parseVariationAttributes(value), previous, Number(prodSellingPrice) || 0, Number(prodStock) || 0)); }
                    catch (error) { showToast(error instanceof Error ? error.message : 'Could not generate variations.', 'error'); }
                  }}
                  placeholder={'Color: Black, White\nSize: 40, 41, 42'}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-[#056B4E]"
                />
                {parseVariationAttributes(prodVariationAttributes).length > 0 && <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                  <table className="w-full min-w-[720px] text-left text-[11px]">
                    <thead className="bg-gray-50 text-gray-500"><tr><th className="px-2.5 py-2">Options</th><th className="px-2.5 py-2">Price (RWF)</th><th className="px-2.5 py-2">Stock</th><th className="px-2.5 py-2">SKU</th><th className="px-2.5 py-2">Image</th><th className="px-2.5 py-2">Available</th></tr></thead>
                    <tbody className="divide-y divide-gray-100">{prodVariants.map((variant, index) => <tr key={variant.id || JSON.stringify(variant.attributes)}>
                      <td className="px-2.5 py-2 font-semibold text-gray-800">{Object.entries(variant.attributes).map(([key, value]) => `${key}: ${value}`).join(' · ')}</td>
                      <td className="px-2.5 py-2"><input aria-label="Variation price" type="number" min="0" step="1" value={variant.price} onChange={(event) => setProdVariants((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, price: Number(event.target.value) } : row))} className="w-24 rounded-lg border border-gray-200 px-2 py-1.5" /></td>
                      <td className="px-2.5 py-2"><input aria-label="Variation stock" type="number" min="0" step="1" value={variant.stock} onChange={(event) => setProdVariants((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, stock: Number(event.target.value) } : row))} className="w-20 rounded-lg border border-gray-200 px-2 py-1.5" /></td>
                      <td className="px-2.5 py-2"><input aria-label="Variation SKU" type="text" value={variant.sku || ''} onChange={(event) => setProdVariants((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, sku: event.target.value } : row))} className="w-28 rounded-lg border border-gray-200 px-2 py-1.5" /></td>
                      <td className="px-2.5 py-2"><label className="cursor-pointer rounded-lg border border-gray-200 px-2 py-1.5 text-gray-600">{variant.image ? 'Change' : 'Upload'}<input aria-label="Variation image" type="file" accept="image/*" className="hidden" onChange={async (event) => { const file = event.target.files?.[0]; if (file) { try { const source = await imageFileToDataUrl(file); setProdVariants((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, image: source } : row)); } catch { showToast('Could not read variation image.', 'error'); } } event.target.value = ''; }} /></label></td>
                      <td className="px-2.5 py-2"><input aria-label="Variation available" type="checkbox" checked={variant.isAvailable} onChange={(event) => setProdVariants((rows) => rows.map((row, rowIndex) => rowIndex === index ? { ...row, isAvailable: event.target.checked } : row))} className="h-4 w-4 accent-[#056B4E]" /></td>
                    </tr>)}</tbody>
                  </table>
                </div>}
              </section>

              {/* Description */}
              <div>
                <label className="block font-bold text-gray-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={prodDescription}
                  onChange={(e) => setProdDescription(e.target.value)}
                  placeholder="Tell customers about quality, origin, farm-freshness..."
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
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
                  className="w-1/2 py-2.5 rounded-xl bg-[#056B4E] hover:bg-[#03523B] text-white font-bold cursor-pointer shadow-md transition-all active:scale-95"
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
            className="bg-white rounded-2xl max-w-xl w-full p-4 sm:p-6 space-y-4 shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto"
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
            <div className="bg-[#EAF8F2]/40 border border-[#056B4E]/20 p-3.5 rounded-2xl space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-[#056B4E] uppercase text-[10px] tracking-wider">Customer Information</span>
                <a
                  href={`tel:${selectedOrderDetails.customerPhone}`}
                  className="inline-flex items-center space-x-1 bg-[#056B4E] text-white px-2.5 py-1 rounded-xl font-bold cursor-pointer hover:bg-[#03523B]"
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
                  <MapPin className="w-3.5 h-3.5 text-[#056B4E] shrink-0" />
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
                  <div key={`${item.product.id}-${item.variantId || idx}`} className="p-2.5 flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <img src={item.product.image || undefined} alt={item.product.name} className="w-8 h-8 rounded-lg object-contain bg-gray-50" />
                      <div>
                        <div className="font-bold text-gray-800">{item.product.name}</div>
                        <div className="text-[10px] text-gray-400">{item.product.unit || '1 unit'} · {item.quantity} qty</div>
                        {item.selectedAttributes && <div className="text-[10px] text-gray-500">{Object.entries(item.selectedAttributes).map(([name, value]) => `${name}: ${value}`).join(' · ')}</div>}
                      </div>
                    </div>
                    <div className="font-extrabold text-gray-900">
                      {(item.price * item.quantity).toLocaleString()} RWF
                    </div>
                  </div>
                ))}
              </div>
              {selectedOrderDetails.notes && (
                <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900">
                  <span className="font-bold">Customer notes and product options:</span>
                  <p className="mt-1 whitespace-pre-line">{selectedOrderDetails.notes}</p>
                </div>
              )}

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
                  <span className="text-[#056B4E]">{selectedOrderDetails.totalPrice.toLocaleString()} RWF</span>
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
                    className="flex-1 py-2.5 px-3 bg-[#056B4E] hover:bg-[#03523B] text-white text-xs font-bold rounded-xl cursor-pointer"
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
                    className="flex-1 py-2.5 px-3 bg-[#056B4E] hover:bg-[#03523B] text-white text-xs font-bold rounded-xl cursor-pointer"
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
                    onClick={() => setConfirmCancelOrder(selectedOrderDetails)}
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

      {/* Confirm Delete Product Modal */}
      {productToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setProductToDelete(null)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Delete product?</h3>
              <p className="text-xs leading-relaxed text-slate-500">
                <span className="font-semibold text-slate-800">{productToDelete.name}</span> will be permanently removed from your store catalog.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep product
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetId = productToDelete.id;
                  setProductToDelete(null);
                  void deleteProduct(targetId).catch(() => undefined);
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Cancel Order Modal */}
      {confirmCancelOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
          onClick={() => setConfirmCancelOrder(null)}
        >
          <div
            className="w-full max-w-sm space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900">Cancel order {confirmCancelOrder.orderNumber}?</h3>
              <p className="text-xs leading-relaxed text-slate-500">
                This will mark the order as cancelled and stop fulfillment.
              </p>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmCancelOrder(null)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Keep order
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmCancelOrder;
                  setConfirmCancelOrder(null);
                  cancelOrder(target.id);
                  if (selectedOrderDetails?.id === target.id) {
                    setSelectedOrderDetails({ ...target, status: 'Cancelled' });
                  }
                }}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
              >
                Cancel order
              </button>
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
            className="bg-white rounded-2xl max-w-md w-full p-4 sm:p-5 space-y-3 shadow-2xl relative"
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

            <div className="p-3 bg-[#EAF8F2] rounded-2xl text-xs space-y-1">
              <div className="flex justify-between font-bold text-gray-800">
                <span>Payment Mode:</span>
                <span className="text-[#056B4E]">MTN MoMo Rwanda</span>
              </div>
              <div className="flex justify-between text-gray-600 text-[11px]">
                <span>Status:</span>
                <span className="font-semibold text-emerald-700">Transaction Confirmed</span>
              </div>
            </div>

            <button
              onClick={() => setPreviewProofModalUrl(null)}
              className="w-full py-2.5 bg-[#056B4E] text-white font-bold rounded-xl text-xs cursor-pointer"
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
      <nav aria-label="Seller Navigation" className="fixed bottom-3 left-1/2 z-40 w-[min(96vw,780px)] -translate-x-1/2 rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-2 shadow-[0_12px_45px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:bottom-5 sm:px-3">
        <div className="flex items-center justify-around gap-1">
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
                <span className="absolute -top-1.5 -right-2.5 bg-[#F06522] text-white text-[9px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center animate-pulse">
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
