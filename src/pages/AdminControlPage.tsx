import React, { useState, useEffect, useRef } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { 
  ShieldCheck, 
  LayoutDashboard, 
  ShoppingBag, 
  Bike, 
  Store, 
  Megaphone, 
  Users, 
  Settings, 
  CheckCircle2, 
  AlertCircle, 
  Search, 
  Eye, 
  Phone, 
  MapPin, 
  X, 
  Plus, 
  FileText, 
  Wallet, 
  ArrowUpRight, 
  Sliders, 
  UserPlus, 
  CreditCard,
  Pause,
  Play,
  Trash2,
  Receipt,
  Navigation,
  AlertTriangle,
  Check,
  FileCheck,
  Bell,
  Clock,
  LogOut,
  Percent,
  Mail,
  MessageSquare,
  Lock,
  Unlock,
  ExternalLink,
  Camera,
  RefreshCw,
  RotateCcw
} from 'lucide-react';
import type { Order, Rider, RiderApplication, StaffMember, Shop } from '../types';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { getSignedProofUrl } from '../lib/supabase';
import { ShopImage } from '../components/ShopImage';

export const AdminControlPage: React.FC = () => {
  const { 
    shops, 
    refreshMarketplaceData,
    deliveryRules, 
    updateDeliveryRules,
    uploadRiderAgreement,
    uploadRiderAppRelease,
    orderAlertsEnabled,
    toggleOrderAlerts,
    orders,
    markOrderPaid,
    rejectPaymentProof,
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
    riderApplications,
    reviewRiderApplication,
    openRiderApplicationDocument,
    getShopApplicationDocuments,
    approveRiderWithdrawal,
    rejectRiderWithdrawal,
    addStaffMember,
    toggleStaffStatus,
    addMarketplaceAd,
    toggleMarketplaceAd,
    deleteMarketplaceAd,
    updateShopCommission,
    updateStaffPermissions,
    setCurrentPage,
    navigateToShop,
    showToast,
    currentUser,
    logoutUser
  } = useMarketplace();

  // Active Navigation Tab & Sidebar Control
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'riders' | 'shops' | 'ads' | 'staff' | 'settings'>('overview');
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [liveTime, setLiveTime] = useState<string>('');
  const [isRefreshingApplications, setIsRefreshingApplications] = useState(false);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setLiveTime(
        now.toLocaleString('en-GB', {
          timeZone: 'Africa/Kigali',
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

  // "More" Sheet on Mobile
  const [showMoreMobileMenu, setShowMoreMobileMenu] = useState(false);

  // Orders State & Filters
  const [orderFilterStatus, setOrderFilterStatus] = useState<string>('All');
  const [orderSearchQuery, setOrderSearchQuery] = useState<string>('');
  const [selectedOrderDetails, setSelectedOrderDetails] = useState<Order | null>(null);
  const [selectedRiderToAssign, setSelectedRiderToAssign] = useState<string>('');
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(null);

  // Riders Sub-Tab & Modals
  const [riderSubTab, setRiderSubTab] = useState<'active' | 'withdrawals' | 'applications'>('active');
  const [selectedRiderForDocs, setSelectedRiderForDocs] = useState<Rider | null>(null);
  const [selectedRiderApplication, setSelectedRiderApplication] = useState<RiderApplication | null>(null);
  const [selectedWithdrawalToApprove, setSelectedWithdrawalToApprove] = useState<string | null>(null);
  const [withdrawalTxRef, setWithdrawalTxRef] = useState<string>('');

  // Staff Modal State
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffMember['role']>('Dispatcher');
  const [newStaffPermissions, setNewStaffPermissions] = useState<string[]>(['overview', 'orders', 'shops']);
  const [staffToEditPermissions, setStaffToEditPermissions] = useState<StaffMember | null>(null);
  const [editPermissionsList, setEditPermissionsList] = useState<string[]>([]);

  // Ads Modal State
  const [showCreateAdModal, setShowCreateAdModal] = useState(false);
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdSubtitle, setNewAdSubtitle] = useState('');
  const [newAdBadge, setNewAdBadge] = useState('Special Promo');
  const [newAdImageUrl, setNewAdImageUrl] = useState('');
  const [newAdTargetType, setNewAdTargetType] = useState<'shop' | 'category' | 'external'>('category');
  const [newAdTargetValue, setNewAdTargetValue] = useState('Groceries');
  const adImageFileInputRef = useRef<HTMLInputElement>(null);

  // Shops Management & Audit State
  const [shopSubTab, setShopSubTab] = useState<'live' | 'pending' | 'settlements'>('live');
  const [shopSearchQuery, setShopSearchQuery] = useState<string>('');
  const [selectedShopForLocation, setSelectedShopForLocation] = useState<Shop | null>(null);
  const [selectedShopForDocs, setSelectedShopForDocs] = useState<Shop | null>(null);
  const [shopApplicationDocuments, setShopApplicationDocuments] = useState<NonNullable<Shop['documents']>>([]);
  const [shopApplicationDocumentsError, setShopApplicationDocumentsError] = useState<string | null>(null);
  const [selectedShopForSettle, setSelectedShopForSettle] = useState<{ shop: Shop; type: 'delivery_fees' | 'commission'; amount: number } | null>(null);
  const [selectedShopForCommission, setSelectedShopForCommission] = useState<Shop | null>(null);
  const [customCommissionRateInput, setCustomCommissionRateInput] = useState<string>('');
  const [settleNote, setSettleNote] = useState<string>('');
  const [shopToDelete, setShopToDelete] = useState<Shop | null>(null);
  const [rejectingShop, setRejectingShop] = useState<Shop | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const selectedShopDocumentId = selectedShopForDocs?.id;

  useEffect(() => {
    if (!selectedShopDocumentId) {
      setShopApplicationDocuments([]);
      setShopApplicationDocumentsError(null);
      return;
    }

    let active = true;
    setShopApplicationDocumentsError(null);
    void getShopApplicationDocuments(selectedShopDocumentId)
      .then((documents) => {
        if (active) setShopApplicationDocuments(documents);
      })
      .catch((error: unknown) => {
        if (active) setShopApplicationDocumentsError(
          error instanceof Error ? error.message : 'Unable to load shop documents.'
        );
      });

    return () => {
      active = false;
    };
  }, [selectedShopDocumentId, getShopApplicationDocuments]);

  // Delivery & Commission Rules Form State
  const [commissionRate, setCommissionRate] = useState<string>(deliveryRules.salesCommissionPercent.toString());
  const [baseFee, setBaseFee] = useState<string>(deliveryRules.deliveryBaseFee.toString());
  const [ratePerKm, setRatePerKm] = useState<string>(deliveryRules.ratePerKm.toString());
  const [ratePerKg, setRatePerKg] = useState<string>(deliveryRules.ratePerKg.toString());
  const [riderCommissionRate, setRiderCommissionRate] = useState<string>(String(deliveryRules.riderCommissionPercent));
  const [supportPhone, setSupportPhone] = useState<string>(deliveryRules.supportPhone || '+250 788 999 000');
  const [supportWhatsapp, setSupportWhatsapp] = useState<string>(deliveryRules.supportWhatsapp || '+250 788 999 001');
  const [supportEmail, setSupportEmail] = useState<string>(deliveryRules.supportEmail || 'support@koramarket.rw');
  const [termsUrl, setTermsUrl] = useState<string>(deliveryRules.termsUrl || 'https://koramarket.rw/terms-and-conditions');
  const [privacyUrl, setPrivacyUrl] = useState<string>(deliveryRules.privacyUrl || 'https://koramarket.rw/privacy-policy');
  const [refundPolicyUrl, setRefundPolicyUrl] = useState<string>(deliveryRules.refundPolicyUrl || 'https://koramarket.rw/refund-policy');
  const [isSavingRules, setIsSavingRules] = useState(false);
  const [riderAgreementFile, setRiderAgreementFile] = useState<File | null>(null);
  const [isUploadingRiderAgreement, setIsUploadingRiderAgreement] = useState(false);
  const [riderAppFile, setRiderAppFile] = useState<File | null>(null);
  const [isUploadingRiderApp, setIsUploadingRiderApp] = useState(false);

  const hasUnsavedRules = (
    commissionRate !== String(deliveryRules.salesCommissionPercent) ||
    baseFee !== String(deliveryRules.deliveryBaseFee) ||
    ratePerKm !== String(deliveryRules.ratePerKm) ||
    ratePerKg !== String(deliveryRules.ratePerKg) ||
    riderCommissionRate !== String(deliveryRules.riderCommissionPercent) ||
    supportPhone !== (deliveryRules.supportPhone || '') ||
    supportWhatsapp !== (deliveryRules.supportWhatsapp || '') ||
    supportEmail !== (deliveryRules.supportEmail || '') ||
    termsUrl !== (deliveryRules.termsUrl || '') ||
    privacyUrl !== (deliveryRules.privacyUrl || '') ||
    refundPolicyUrl !== (deliveryRules.refundPolicyUrl || '')
  );

  const handleResetRules = () => {
    setCommissionRate(String(deliveryRules.salesCommissionPercent));
    setBaseFee(String(deliveryRules.deliveryBaseFee));
    setRatePerKm(String(deliveryRules.ratePerKm));
    setRatePerKg(String(deliveryRules.ratePerKg));
    setRiderCommissionRate(String(deliveryRules.riderCommissionPercent));
    setSupportPhone(deliveryRules.supportPhone || '');
    setSupportWhatsapp(deliveryRules.supportWhatsapp || '');
    setSupportEmail(deliveryRules.supportEmail || '');
    setTermsUrl(deliveryRules.termsUrl || '');
    setPrivacyUrl(deliveryRules.privacyUrl || '');
    setRefundPolicyUrl(deliveryRules.refundPolicyUrl || '');
  };

  const configuredSupportCount = [supportPhone.trim(), supportWhatsapp.trim(), supportEmail.trim()].filter(Boolean).length;
  const configuredPoliciesCount = [termsUrl.trim(), privacyUrl.trim(), refundPolicyUrl.trim()].filter(Boolean).length;
  const parsedBaseFee = Number.isFinite(Number(baseFee)) ? Math.max(0, Number(baseFee)) : 0;
  const parsedRatePerKm = Number.isFinite(Number(ratePerKm)) ? Math.max(0, Number(ratePerKm)) : 0;
  const parsedRatePerKg = Number.isFinite(Number(ratePerKg)) ? Math.max(0, Number(ratePerKg)) : 0;
  const sampleDeliveryFee = Math.round(parsedBaseFee + parsedRatePerKm * 1.5 + parsedRatePerKg * 2);

  useEffect(() => {
    setCommissionRate(String(deliveryRules.salesCommissionPercent));
    setRiderCommissionRate(String(deliveryRules.riderCommissionPercent));
    setBaseFee(String(deliveryRules.deliveryBaseFee));
    setRatePerKm(String(deliveryRules.ratePerKm));
    setRatePerKg(String(deliveryRules.ratePerKg));
    setSupportPhone(deliveryRules.supportPhone || '');
    setSupportWhatsapp(deliveryRules.supportWhatsapp || '');
    setSupportEmail(deliveryRules.supportEmail || '');
    setTermsUrl(deliveryRules.termsUrl || '');
    setPrivacyUrl(deliveryRules.privacyUrl || '');
    setRefundPolicyUrl(deliveryRules.refundPolicyUrl || '');
  }, [deliveryRules]);

  // Platform Metrics
  const completedOrders = orders.filter((o) => o.status === 'Delivered');
  const pendingOrders = orders.filter((o) => o.status === 'Received' || o.status === 'Accepted');
  const liveRiders = riders.filter((r) => r.status === 'Active' || r.status === 'On Delivery');
  const pendingRiderApplications = riderApplications.filter((application) => application.status === 'Pending');
  const pendingWithdrawals = riderWithdrawals.filter((w) => w.status === 'Pending');

  // Filtered Orders
  const filteredOrders = orders.filter((order) => {
    const matchesStatus = orderFilterStatus === 'All' ? true : order.status === orderFilterStatus;
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      order.customerName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      order.shopName.toLowerCase().includes(orderSearchQuery.toLowerCase()) ||
      (order.rider?.name && order.rider.name.toLowerCase().includes(orderSearchQuery.toLowerCase()));
    return matchesStatus && matchesSearch;
  });

  // Handle Save Commission Rules
  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    const values = [commissionRate, baseFee, ratePerKm, ratePerKg, riderCommissionRate].map(Number);
    if (values.some((value) => !Number.isFinite(value) || value < 0) || values[0] > 100 || values[4] >= 100) {
      showToast('Enter valid non-negative amounts and a commission between 0 and 100%.', 'error');
      return;
    }
    setIsSavingRules(true);
    try {
      await updateDeliveryRules({
        salesCommissionPercent: values[0],
        riderCommissionPercent: values[4],
        deliveryBaseFee: values[1],
        ratePerKm: values[2],
        ratePerKg: values[3],
        supportPhone,
        supportWhatsapp,
        supportEmail,
        termsUrl,
        privacyUrl,
        refundPolicyUrl
      });
    } catch (error) {
      showToast(`Unable to save delivery settings: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error');
    } finally {
      setIsSavingRules(false);
    }
  };

  const handleUploadRiderAgreement = async () => {
    if (!riderAgreementFile) {
      showToast('Choose the rider agreement PDF first.', 'error');
      return;
    }
    setIsUploadingRiderAgreement(true);
    try {
      await uploadRiderAgreement(riderAgreementFile);
      setRiderAgreementFile(null);
    } catch (error) {
      showToast(`Unable to publish rider agreement: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error');
    } finally {
      setIsUploadingRiderAgreement(false);
    }
  };

  const handleUploadRiderApp = async () => {
    if (!riderAppFile) {
      showToast('Choose the rider app APK first.', 'error');
      return;
    }
    setIsUploadingRiderApp(true);
    try {
      await uploadRiderAppRelease(riderAppFile);
      setRiderAppFile(null);
    } catch (error) {
      showToast(`Unable to publish rider app: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error');
    } finally {
      setIsUploadingRiderApp(false);
    }
  };

  // Handle Create Staff Member
  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName || !newStaffEmail) {
      showToast('Please provide a staff name and email', 'error');
      return;
    }
    try {
    await addStaffMember({
      name: newStaffName,
      email: newStaffEmail,
      phone: newStaffPhone || '+250 788 000 000',
      role: newStaffRole,
      status: 'Active',
      permissions: newStaffPermissions
    });
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPhone('');
    setNewStaffPermissions(['overview', 'orders', 'shops']);
    setShowCreateStaffModal(false);
    } catch (error) {
      showToast(`Unable to save staff record: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error');
    }
  };

  // Handle Create Ad Banner
  const handleCreateAd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdTitle) {
      showToast('Please enter an ad campaign title', 'error');
      return;
    }
    try {
    await addMarketplaceAd({
      title: newAdTitle,
      subtitle: newAdSubtitle || 'Fresh deals available today',
      badge: newAdBadge || 'Promotion',
      imageUrl: newAdImageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
      targetType: newAdTargetType,
      targetValue: newAdTargetValue,
      active: true
    });
    setNewAdTitle('');
    setNewAdSubtitle('');
    setShowCreateAdModal(false);
    } catch (error) {
      showToast(`Unable to save promotion: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24">
      
      {/* ========================================================
          TOP SUPER ADMIN CONTROL BAR
         ======================================================== */}
      <header className="sticky top-2 z-30 mb-5 rounded-xl border border-slate-200/90 bg-white/95 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] backdrop-blur-md sm:top-3 sm:mb-6">
        <div className="flex h-14 items-center justify-between gap-3 px-3 sm:h-16 sm:px-4">
          {/* Left: Brand Identity */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#056B4E] text-xs font-bold tracking-tight text-white shadow-xs sm:h-10 sm:w-10">
              K
            </div>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-bold tracking-tight text-slate-900 sm:text-[15px]">
                  Kora Admin
                </h1>
                <span className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold leading-none text-emerald-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Online
                </span>
              </div>
              <div className="mt-0.5 truncate text-[11px] font-medium text-slate-500">
                Platform Operations
              </div>
            </div>
          </div>

          {/* Right: Clock, Marketplace, Notifications & Account */}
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

            {/* Notifications Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                aria-label="System notifications"
                title="System Operational Notifications"
                className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
              >
                <Bell className="h-4 w-4" />
                {(pendingOrders.length + shops.filter((s) => s.status === 'Pending').length + pendingWithdrawals.length) > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F06522] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {pendingOrders.length + shops.filter((s) => s.status === 'Pending').length + pendingWithdrawals.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotificationsDropdown && (
                <>
                  <div
                    className="fixed inset-0 z-40 bg-slate-950/20 backdrop-blur-[1px] sm:bg-transparent sm:backdrop-blur-none"
                    onClick={() => setShowNotificationsDropdown(false)}
                  />
                  <div
                    className="fixed inset-x-3 top-20 z-50 w-auto rounded-2xl border border-slate-200 bg-white p-3.5 text-xs shadow-xl animate-in fade-in zoom-in-95 duration-100 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-80"
                    onClick={() => setShowNotificationsDropdown(false)}
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="font-bold text-slate-900">System Tasks</span>
                      <span className="text-[10px] font-medium text-slate-400">Live Queue</span>
                    </div>

                    <div className="space-y-1.5 pt-2">
                      <button
                        onClick={() => setActiveTab('orders')}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl p-2 text-left transition hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2">
                          <ShoppingBag className="h-3.5 w-3.5 text-blue-600" />
                          <span className="font-semibold text-slate-800">Pending Orders</span>
                        </div>
                        <span className="rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                          {pendingOrders.length}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('shops');
                          setShopSubTab('pending');
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl p-2 text-left transition hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2">
                          <Store className="h-3.5 w-3.5 text-amber-600" />
                          <span className="font-semibold text-slate-800">Shop Requests</span>
                        </div>
                        <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                          {shops.filter((s) => s.status === 'Pending').length}
                        </span>
                      </button>

                      <button
                        onClick={() => {
                          setActiveTab('riders');
                          setRiderSubTab('withdrawals');
                        }}
                        className="flex w-full cursor-pointer items-center justify-between rounded-xl p-2 text-left transition hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-2">
                          <Bike className="h-3.5 w-3.5 text-emerald-600" />
                          <span className="font-semibold text-slate-800">Rider Payouts</span>
                        </div>
                        <span className="rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                          {pendingWithdrawals.length}
                        </span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>

            <span className="h-5 w-px bg-slate-200" aria-hidden="true" />

            {/* Profile & Sign Out */}
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 md:flex">
                <div className="grid h-7 w-7 shrink-0 place-items-center overflow-hidden rounded-full border border-slate-200 bg-emerald-50 text-[10px] font-bold text-[#056B4E]">
                  {currentUser?.avatar ? <img src={currentUser.avatar} alt="" className="h-full w-full object-cover" /> : (currentUser?.name || 'A').slice(0, 1).toUpperCase()}
                </div>
                <span className="max-w-[110px] truncate text-xs font-semibold text-slate-700">
                  {currentUser?.name || 'Administrator'}
                </span>
              </div>

              <button
                type="button"
                onClick={logoutUser}
                aria-label="Sign out of platform"
                title="Sign out"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-transparent px-2 text-xs font-semibold text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 cursor-pointer sm:px-2.5"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">Sign out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-12 lg:gap-5">
        {/* Main Dashboard Content */}
        <div className="lg:col-span-12 space-y-6">
          
          {/* ====================================================
              TAB 1: OVERVIEW & KPIS
             ==================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Marketplace Overview & Health
                </h2>
              </div>

              {/* 4 Core Top Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Completed Orders</span>
                  <div className="text-2xl sm:text-3xl font-bold text-[#056B4E]">{completedOrders.length}</div>
                  <div className="text-[10px] text-gray-400">Total fulfilled deliveries</div>
                </div>

                <div className="bg-[#FFF8F4] p-4 sm:p-5 rounded-2xl sm:rounded-2xl border border-[#F06522]/20 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-[#F06522] font-semibold">Pending Orders</span>
                  <div className="text-2xl sm:text-3xl font-bold text-[#F06522]">{pendingOrders.length}</div>
                  <div className="text-[10px] text-[#F06522]/80">Awaiting merchant or rider</div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Live Fleet Riders</span>
                  <div className="text-2xl sm:text-3xl font-bold text-[#056B4E]">{liveRiders.length}</div>
                  <div className="text-[10px] text-gray-400">{riders.length} total registered</div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Pending Approvals</span>
                  <div className="text-2xl sm:text-3xl font-bold text-[#7C3AED]">
                    {pendingRiderApplications.length + pendingWithdrawals.length}
                  </div>
                  <div className="text-[10px] text-gray-400">Riders & MoMo payouts</div>
                </div>
              </div>

              {/* Action Banner for pending items */}
              {(pendingRiderApplications.length > 0 || pendingWithdrawals.length > 0) && (
                <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center space-x-3">
                    <div className="w-9 h-9 rounded-xl bg-[#F06522] text-white flex items-center justify-center font-bold shrink-0">
                      <AlertCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="font-extrabold text-gray-900">Immediate Action Required</div>
                      <div className="text-gray-600 text-[11px]">
                        {pendingRiderApplications.length} rider applications to review · {pendingWithdrawals.length} rider wallet withdrawals waiting for approval.
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setActiveTab('riders');
                      setRiderSubTab(pendingRiderApplications.length > 0 ? 'applications' : 'withdrawals');
                    }}
                    className="px-4 py-2 bg-[#F06522] hover:bg-[#D85312] text-white font-bold rounded-xl transition-all cursor-pointer text-xs self-start sm:self-center shrink-0"
                  >
                    Open Rider Management
                  </button>
                </div>
              )}

              {/* Recent Orders Overview Feed */}
              <div className="bg-white rounded-2xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-bold text-gray-900">Live Orders Across Marketplace</h3>
                  <button
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-bold text-[#056B4E] hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    <span>View All Orders ({orders.length})</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="divide-y divide-gray-100">
                  {orders.slice(0, 5).map((ord) => (
                    <div 
                      key={ord.id}
                      onClick={() => setSelectedOrderDetails(ord)}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-gray-50/80 p-2 rounded-2xl transition-colors cursor-pointer text-xs"
                    >
                      <div className="flex items-center space-x-3">
                        <div className="w-9 h-9 rounded-xl bg-gray-100 text-[#056B4E] font-extrabold flex items-center justify-center shrink-0">
                          #{ord.orderNumber.replace('#KORA-', '')}
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-bold text-gray-900">{ord.customerName}</span>
                            <span className="text-gray-400">·</span>
                            <span className="text-[#056B4E] font-semibold">{ord.shopName}</span>
                          </div>
                          <p className="text-gray-500 text-[11px] truncate max-w-xs">{ord.deliveryAddress}</p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-3 self-end sm:self-center">
                        <div className="text-right">
                          <div className="font-extrabold text-gray-900">{ord.totalPrice.toLocaleString()} RWF</div>
                          <div className="text-[10px] text-gray-400">
                            {ord.rider ? `Rider: ${ord.rider.name.split(' ')[0]}` : <span className="text-rose-500 font-bold">Unassigned</span>}
                          </div>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                          ord.status === 'Delivered'
                            ? 'bg-emerald-100 text-emerald-800'
                            : ord.status === 'Cancelled'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {ord.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              TAB 2: ORDERS PAGE (THE CONTROLLER OF ALL ORDERS)
             ==================================================== */}
          {activeTab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Central Order Control Room
                </h2>
              </div>

              {/* Filters & Search */}
              <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-xs space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="Search Order #, customer name, shop, or rider..."
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200/80 rounded-2xl text-xs focus:outline-none focus:border-[#056B4E]"
                    />
                  </div>

                  {/* Status Pills */}
                  <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar py-0.5">
                    {['All', 'Received', 'Accepted', 'Preparing', 'Rider assigned', 'Picked up', 'Delivered', 'Cancelled'].map((status) => (
                      <button
                        key={status}
                        onClick={() => setOrderFilterStatus(status)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                          orderFilterStatus === status
                            ? 'bg-[#056B4E] text-white shadow-xs'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Orders Table */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3.5 font-bold">Order</th>
                        <th className="py-3 px-3.5 font-bold">Customer & Phone</th>
                        <th className="py-3 px-3.5 font-bold">Shop</th>
                        <th className="py-3 px-3.5 font-bold">Amount</th>
                        <th className="py-3 px-3.5 font-bold">Assigned Rider</th>
                        <th className="py-3 px-3.5 font-bold">Payment</th>
                        <th className="py-3 px-3.5 font-bold">Status</th>
                        <th className="py-3 px-3.5 text-right font-bold">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredOrders.map((ord) => (
                        <tr 
                          key={ord.id}
                          className="hover:bg-gray-50/70 transition-colors cursor-pointer"
                          onClick={() => setSelectedOrderDetails(ord)}
                        >
                          <td className="py-3 px-4 font-extrabold text-[#056B4E]">
                            #{ord.orderNumber.replace('#KORA-', '')}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-gray-900">{ord.customerName}</div>
                            <div className="text-[11px] text-gray-400">{ord.customerPhone}</div>
                          </td>
                          <td className="py-3 px-4 font-semibold text-[#056B4E]">
                            {ord.shopName}
                          </td>
                          <td className="py-3 px-4 font-bold text-gray-900">
                            {ord.totalPrice.toLocaleString()} RWF
                          </td>
                          <td className="py-3 px-4">
                            {ord.rider ? (
                              <div className="flex items-center space-x-1.5">
                                <Bike className="w-3.5 h-3.5 text-[#056B4E]" />
                                <span className="font-bold text-gray-800">{ord.rider.name}</span>
                              </div>
                            ) : (
                              <span className="text-[10px] font-bold text-rose-600 bg-rose-50 px-2 py-0.5 rounded-full border border-rose-200">
                                Unassigned
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ord.paymentStatus === 'Paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ord.paymentStatus === 'Pending verification'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-gray-100 text-gray-600'
                            }`}>
                              {ord.paymentStatus}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              ord.status === 'Delivered'
                                ? 'bg-emerald-100 text-emerald-800'
                                : ord.status === 'Cancelled'
                                ? 'bg-rose-100 text-rose-800'
                                : 'bg-sky-100 text-sky-800'
                            }`}>
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedOrderDetails(ord);
                              }}
                              className="px-2.5 py-1 bg-gray-100 hover:bg-[#056B4E] hover:text-white text-gray-700 font-bold rounded-xl text-[11px] transition-all cursor-pointer"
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

          {/* ====================================================
              TAB 3: RIDERS & PAYOUTS PAGE
             ==================================================== */}
          {activeTab === 'riders' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Riders Fleet & Wallet Payouts
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Rider funds wallet</div>
                  <div className="mt-1 text-xl font-extrabold text-[#056B4E]">{platformWallet.riderFundsBalance.toLocaleString()} RWF</div>
                  <div className="mt-1 text-[10px] text-gray-500">Shop remittances less paid and pending rider payouts ({platformWallet.pendingRiderPayouts.toLocaleString()} RWF pending)</div>
                </div>
                <div className="rounded-2xl border border-amber-100 bg-white p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Commission wallet</div>
                  <div className="mt-1 text-xl font-extrabold text-amber-700">{platformWallet.commissionBalance.toLocaleString()} RWF</div>
                  <div className="mt-1 text-[10px] text-gray-500">Rider withdrawal and shop commissions received</div>
                </div>
                <div className="rounded-2xl border border-blue-100 bg-white p-4 shadow-xs">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-500">Rider payout activity</div>
                  <div className="mt-1 text-sm font-extrabold text-slate-800">{platformWallet.riderPayoutsSent.toLocaleString()} RWF sent</div>
                  <div className="mt-1 text-[10px] text-gray-500">Remittances in {platformWallet.riderRemittancesReceived.toLocaleString()} · Commissions {platformWallet.commissionsReceived.toLocaleString()} RWF</div>
                </div>
              </div>

              {/* Rider Sub-tabs */}
              <div className="flex items-center space-x-2 border-b border-gray-200 pb-3">
                <button
                  onClick={() => setRiderSubTab('active')}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                    riderSubTab === 'active'
                      ? 'bg-[#056B4E] text-white shadow-xs'
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  Active Fleet ({riders.filter((r) => r.applicationStatus === 'Approved').length})
                </button>

                <button
                  onClick={() => setRiderSubTab('withdrawals')}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                    riderSubTab === 'withdrawals'
                      ? 'bg-[#056B4E] text-white shadow-xs'
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span>Wallet Withdrawals</span>
                  {pendingWithdrawals.length > 0 && (
                    <span className="bg-[#F06522] text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {pendingWithdrawals.length} New
                    </span>
                  )}
                </button>

                <button
                  onClick={() => setRiderSubTab('applications')}
                  className={`px-4 py-2 rounded-2xl text-xs font-bold transition-all cursor-pointer flex items-center space-x-2 ${
                    riderSubTab === 'applications'
                      ? 'bg-[#056B4E] text-white shadow-xs'
                      : 'bg-white text-gray-600 hover:bg-gray-100'
                  }`}
                >
                  <span>Pending Onboarding</span>
                  {pendingRiderApplications.length > 0 && (
                    <span className="bg-[#2DD4BF] text-[#0A2E23] text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                      {pendingRiderApplications.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Sub-tab 1: Active Riders */}
              {riderSubTab === 'active' && (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                        <tr>
                          <th className="py-3 px-3.5 font-bold">Rider</th>
                          <th className="py-3 px-3.5 font-bold">Plate</th>
                          <th className="py-3 px-3.5 font-bold">Phone</th>
                          <th className="py-3 px-3.5 font-bold">Completed Trips</th>
                          <th className="py-3 px-3.5 font-bold">Wallet Balance</th>
                          <th className="py-3 px-3.5 font-bold">Total Earned</th>
                          <th className="py-3 px-3.5 font-bold">Status</th>
                          <th className="py-3 px-3.5 text-right font-bold">Credentials</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {riders.filter((r) => r.applicationStatus === 'Approved').map((rider) => (
                          <tr key={rider.id} className="hover:bg-gray-50/70 transition-colors">
                            <td className="py-3 px-4">
                              <div className="flex items-center space-x-2.5">
                                <div className="w-8 h-8 rounded-full bg-emerald-100 text-[#056B4E] font-extrabold flex items-center justify-center shrink-0">
                                  {rider.letter}
                                </div>
                                <div>
                                  <div className="font-bold text-gray-900">{rider.name}</div>
                                  <div className="text-[10px] text-gray-400">Rating: ⭐ {rider.rating}</div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono font-bold text-gray-800">
                              {rider.motorcyclePlate}
                            </td>
                            <td className="py-3 px-4 text-gray-600">
                              {rider.phone}
                            </td>
                            <td className="py-3 px-4 font-bold text-gray-900">
                              {rider.tripsCount} trips
                            </td>
                            <td className="py-3 px-4 font-bold text-[#056B4E]">
                              {rider.walletBalance.toLocaleString()} RWF
                            </td>
                            <td className="py-3 px-4 text-gray-500">
                              {rider.totalEarnings.toLocaleString()} RWF
                            </td>
                            <td className="py-3 px-4">
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                rider.status === 'Active'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : rider.status === 'On Delivery'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-gray-100 text-gray-600'
                              }`}>
                                {rider.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right">
                              <button
                                onClick={() => setSelectedRiderForDocs(rider)}
                                className="px-3 py-1 bg-gray-100 hover:bg-[#056B4E] hover:text-white text-gray-700 font-bold rounded-xl text-[11px] transition-all cursor-pointer flex items-center space-x-1 ml-auto"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Inspect Docs</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Sub-tab 2: Wallet Withdrawals */}
              {riderSubTab === 'withdrawals' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                    <div className="p-4 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Wallet className="w-4 h-4 text-[#056B4E]" />
                        <h3 className="font-extrabold text-gray-900 text-xs">Rider Wallet Withdrawal Requests</h3>
                      </div>
                      <span className="text-[11px] text-gray-500">Approving will record proof and update rider app</span>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {riderWithdrawals.map((w) => (
                        <div key={w.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="font-extrabold text-gray-900 text-sm">{w.riderName}</span>
                              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                w.status === 'Approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : w.status === 'Pending'
                                  ? 'bg-amber-100 text-amber-800'
                                  : 'bg-rose-100 text-rose-800'
                              }`}>
                                {w.status}
                              </span>
                            </div>
                            <div className="text-gray-500 text-[11px] mt-0.5">
                              MoMo Destination: <strong>{w.momoNumber}</strong> · Requested {w.requestedAt}
                            </div>
                            {w.transactionRef && (
                              <div className="text-[11px] text-emerald-700 mt-1 font-semibold flex items-center space-x-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Tx Ref: {w.transactionRef}</span>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center space-x-3 self-start sm:self-center">
                            <div className="text-right">
                              <div className="font-bold text-base text-[#056B4E]">{w.payoutAmount.toLocaleString()} RWF</div>
                              <div className="text-[10px] text-gray-500">Net payout · {w.amount.toLocaleString()} gross</div>
                              <div className="text-[10px] text-amber-700">{w.commissionAmount.toLocaleString()} commission ({w.commissionRatePercent}%)</div>
                            </div>

                            {w.status === 'Pending' && (
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => {
                                    setSelectedWithdrawalToApprove(w.id);
                                    setWithdrawalTxRef('');
                                  }}
                                  className="px-3.5 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs"
                                >
                                  Approve & Pay
                                </button>
                                <button
                                  onClick={() => rejectRiderWithdrawal(w.id)}
                                  className="px-3 py-1.5 bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-600 font-bold rounded-xl text-xs transition-all cursor-pointer"
                                >
                                  Reject
                                </button>
                              </div>
                            )}

                            {w.status === 'Approved' && w.proofUrl && (
                              <button
                                onClick={() => setProofPreviewUrl(w.proofUrl!)}
                                className="px-3 py-1.5 bg-[#EAF8F2] text-[#056B4E] hover:bg-[#D1EFE3] font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Payment Proof</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Sub-tab 3: Pending Onboarding Applications */}
              {riderSubTab === 'applications' && (
                <div className="space-y-4">
                  <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                    <div className="p-4 bg-gray-50/80 border-b border-gray-100 flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Bike className="w-4 h-4 text-[#056B4E]" />
                        <h3 className="font-extrabold text-gray-900 text-xs">Rider Applications to Join Marketplace</h3>
                      </div>
                      <span className="text-[11px] text-gray-500">Verify documents before admitting to live fleet</span>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {pendingRiderApplications.length === 0 ? (
                        <div className="p-8 text-center text-gray-500 text-xs">
                          No pending rider applications right now. All applicants have been reviewed!
                        </div>
                      ) : (
                        pendingRiderApplications.map((applicant) => (
                          <div key={applicant.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="flex items-center space-x-3">
                              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 font-extrabold flex items-center justify-center shrink-0">
                                {applicant.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-extrabold text-gray-900 text-sm">{applicant.name}</div>
                                <div className="text-gray-500 text-[11px]">
                                  Phone: <strong>{applicant.phone}</strong> · Motorcycle Plate: <strong>{applicant.motorcyclePlate}</strong>
                                </div>
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  National ID: {applicant.nationalIdNumber} · Submitted {applicant.documents.length} credential documents
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 self-start sm:self-center">
                              <button
                                onClick={() => setSelectedRiderApplication(applicant)}
                                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Inspect Documents</span>
                              </button>

                              <button
                                onClick={() => {
                                  void reviewRiderApplication(applicant.id, true).catch((error: unknown) => {
                                    showToast(error instanceof Error ? error.message : 'Unable to approve rider.', 'error');
                                  });
                                }}
                                className="px-3.5 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs"
                              >
                                Accept & Onboard
                              </button>

                              <button
                                onClick={() => {
                                  const reason = window.prompt('Reason for rejecting this rider application:');
                                  if (reason === null) return;
                                  void reviewRiderApplication(applicant.id, false, reason).catch((error: unknown) => {
                                    showToast(error instanceof Error ? error.message : 'Unable to reject rider.', 'error');
                                  });
                                }}
                                className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold rounded-xl text-xs transition-all cursor-pointer"
                              >
                                Reject
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ====================================================
              TAB 4: SHOPS MASTER CONTROL (LIVE, PENDING & SETTLEMENTS)
             ==================================================== */}
          {activeTab === 'shops' && (
            <div className="space-y-6">
              
              {/* Clean Header (Sub-navigation is now in the fixed sidebar) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                    {shopSubTab === 'live' && 'Live Stores & Commissions'}
                    {shopSubTab === 'pending' && 'Pending Store Verification Requests'}
                    {shopSubTab === 'settlements' && 'Audit & Settlements Ledger'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAF8F2] text-[#056B4E] border border-[#056B4E]/20">
                    {shopSubTab === 'live' && `${shops.filter((s) => s.status === 'Active' || s.status === 'Suspended').length} Stores`}
                    {shopSubTab === 'pending' && `${shops.filter((s) => s.status === 'Pending').length} Applicants`}
                    {shopSubTab === 'settlements' && `${settlementRecords.length} Records`}
                  </span>
                </div>
                {shopSubTab === 'pending' && (
                  <button
                    type="button"
                    disabled={isRefreshingApplications}
                    onClick={() => {
                      setIsRefreshingApplications(true);
                      void refreshMarketplaceData()
                        .then(() => showToast('Shop and rider applications refreshed.', 'success'))
                        .catch((error: unknown) => showToast(
                          error instanceof Error ? `Unable to refresh applications: ${error.message}` : 'Unable to refresh applications.',
                          'error'
                        ))
                        .finally(() => setIsRefreshingApplications(false));
                    }}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                  >
                    <RefreshCw className={`h-4 w-4 ${isRefreshingApplications ? 'animate-spin' : ''}`} />
                    Refresh requests
                  </button>
                )}
              </div>

              {/* Financial & Status KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Gross Lifetime Earnings</span>
                    <h3 className="text-xl sm:text-2xl font-bold text-gray-900 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.totalEarnings || 0), 0).toLocaleString()} <span className="text-xs font-bold text-gray-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Processed across all shops</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-2xl border border-rose-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Unremitted Delivery Fees</span>
                    <h3 className="text-xl sm:text-2xl font-bold text-rose-700 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.unremittedDeliveryFees || 0), 0).toLocaleString()} <span className="text-xs font-bold text-rose-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Held by shops, due to riders</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <Bike className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-2xl border border-amber-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Unpaid Commissions</span>
                    <h3 className="text-xl sm:text-2xl font-bold text-amber-700 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.unpaidCommission || 0), 0).toLocaleString()} <span className="text-xs font-bold text-amber-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Owed to platform agency</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <Receipt className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Pending Applications</span>
                    <h3 className="text-xl sm:text-2xl font-bold text-[#056B4E] mt-0.5">
                      {shops.filter((s) => s.status === 'Pending').length} <span className="text-xs font-bold text-gray-500">Shops</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Waiting for document review</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[#EAF8F2] text-[#056B4E] flex items-center justify-center font-bold">
                    <FileCheck className="w-5 h-5" />
                  </div>
                </div>
              </div>

              {/* Search Bar for Shops */}
              <div className="bg-white p-3 rounded-2xl border border-gray-100 shadow-xs flex items-center space-x-2">
                <Search className="w-4 h-4 text-gray-400 ml-2" />
                <input
                  type="text"
                  value={shopSearchQuery}
                  onChange={(e) => setShopSearchQuery(e.target.value)}
                  placeholder="Search shop by ID (e.g. SHP-101), name, owner, phone or location..."
                  className="w-full bg-transparent text-xs text-gray-800 placeholder-gray-400 outline-none"
                />
                {shopSearchQuery && (
                  <button onClick={() => setShopSearchQuery('')} className="p-1 text-gray-400 hover:text-gray-600 cursor-pointer">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* =========================================================
                  SUB-TAB 1: LIVE SHOPS (ACTIVE & SUSPENDED)
                 ========================================================= */}
              {shopSubTab === 'live' && (
                <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      {/* Consistent System Table Header: Bold & High-Contrast */}
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                        <tr>
                          <th className="py-3 px-3.5 font-bold">Shop ID & Name</th>
                          <th className="py-3 px-3.5 font-bold">Owner & Phone</th>
                          <th className="py-3 px-3.5 font-bold">Location Details</th>
                          <th className="py-3 px-3.5 font-bold text-center">Commission Rate</th>
                          <th className="py-3 px-3.5 font-bold text-right">Total Earnings</th>
                          <th className="py-3 px-3.5 font-bold text-right">Delivery Fees (To Riders)</th>
                          <th className="py-3 px-3.5 font-bold text-right">Unpaid Commission</th>
                          <th className="py-3 px-3.5 font-bold text-center">Status</th>
                          <th className="py-3 px-3.5 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {shops
                          .filter((s) => s.status === 'Active' || s.status === 'Suspended')
                          .filter((s) => {
                            const q = shopSearchQuery.toLowerCase();
                            return (
                              s.name.toLowerCase().includes(q) ||
                              (s.code && s.code.toLowerCase().includes(q)) ||
                              (s.ownerName && s.ownerName.toLowerCase().includes(q)) ||
                              s.phone.toLowerCase().includes(q) ||
                              s.location.toLowerCase().includes(q)
                            );
                          })
                          .map((shop) => (
                            <tr key={shop.id} className="hover:bg-[#EAF8F2]/30 transition-colors">
                              {/* Shop ID & Name */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center space-x-3">
                                  <ShopImage
                                    src={shop.image}
                                    name={shop.name}
                                    className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-gray-200"
                                  />
                                  <div>
                                    <div className="flex items-center space-x-1.5">
                                      <span className="font-extrabold text-gray-900 text-sm">{shop.name}</span>
                                      {shop.isVerified && (
                                        <span title="Verified Store">
                                          <CheckCircle2 className="w-3.5 h-3.5 text-[#056B4E]" />
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center space-x-2 text-[10px] text-gray-500 mt-0.5">
                                      <span className="font-bold px-1.5 py-0.2 rounded-md bg-gray-100 text-gray-800 border border-gray-200">
                                        {shop.code || 'SHP-' + shop.id.slice(-3).toUpperCase()}
                                      </span>
                                      <span>{shop.category}</span>
                                      <span>·</span>
                                      <span>{shop.productsCount} items</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Owner & Phone */}
                              <td className="py-3.5 px-4">
                                <div className="space-y-0.5">
                                  <div className="font-bold text-gray-900">{shop.ownerName || 'Verified Merchant'}</div>
                                  <a
                                    href={`tel:${shop.phone}`}
                                    className="text-[11px] text-[#056B4E] hover:underline font-semibold flex items-center space-x-1"
                                  >
                                    <Phone className="w-3 h-3" />
                                    <span>{shop.phone}</span>
                                  </a>
                                </div>
                              </td>

                              {/* Location with Details Button */}
                              <td className="py-3.5 px-4">
                                <div className="space-y-1">
                                  <div className="text-xs font-semibold text-gray-800 flex items-center space-x-1 truncate max-w-[160px]">
                                    <MapPin className="w-3.5 h-3.5 text-[#056B4E] shrink-0" />
                                    <span className="truncate">{shop.location}</span>
                                  </div>
                                  <button
                                    onClick={() => setSelectedShopForLocation(shop)}
                                    className="text-[10px] font-bold text-[#056B4E] hover:text-[#03523B] hover:underline cursor-pointer flex items-center space-x-0.5"
                                  >
                                    <Navigation className="w-3 h-3" />
                                    <span>View Details & GPS</span>
                                  </button>
                                </div>
                              </td>

                              {/* Shop Custom Commission Rate */}
                              <td className="py-3.5 px-3.5 text-center">
                                <button
                                  onClick={() => {
                                    setSelectedShopForCommission(shop);
                                    setCustomCommissionRateInput(shop.commissionRate !== undefined ? shop.commissionRate.toString() : deliveryRules.salesCommissionPercent.toString());
                                  }}
                                  className="group inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-gray-50 hover:bg-[#EAF8F2] border border-gray-200 hover:border-[#056B4E]/40 transition-all cursor-pointer"
                                  title="Click to configure custom commission rate for this shop"
                                >
                                  <span className="font-bold text-xs text-[#056B4E]">
                                    {shop.commissionRate !== undefined ? `${shop.commissionRate}%` : `${deliveryRules.salesCommissionPercent}%`}
                                  </span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                                    shop.commissionRate !== undefined ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                                  }`}>
                                    {shop.commissionRate !== undefined ? 'Custom' : 'Default'}
                                  </span>
                                  <Percent className="w-3 h-3 text-gray-400 group-hover:text-[#056B4E]" />
                                </button>
                              </td>

                              {/* Total Earnings */}
                              <td className="py-3.5 px-4 text-right">
                                <div className="font-extrabold text-gray-900 text-sm">
                                  {(shop.totalEarnings || 0).toLocaleString()} <span className="text-[10px] text-gray-500 font-normal">RWF</span>
                                </div>
                                <div className="text-[10px] text-gray-400">Gross Processed</div>
                              </td>

                              {/* Unremitted Delivery Fees (Paid to shops, not yet returned to agency for riders) */}
                              <td className="py-3.5 px-4 text-right">
                                <div className={`font-bold text-sm ${
                                  (shop.unremittedDeliveryFees || 0) > 0 ? 'text-rose-600' : 'text-gray-400'
                                }`}>
                                  {(shop.unremittedDeliveryFees || 0).toLocaleString()} <span className="text-[10px] font-normal">RWF</span>
                                </div>
                                {(shop.unremittedDeliveryFees || 0) > 0 ? (
                                  <button
                                    onClick={() =>
                                      setSelectedShopForSettle({
                                        shop,
                                        type: 'delivery_fees',
                                        amount: shop.unremittedDeliveryFees || 0
                                      })
                                    }
                                    className="mt-1 px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 font-extrabold rounded-lg text-[10px] transition-all cursor-pointer inline-flex items-center space-x-1 border border-rose-200"
                                    title="Mark delivery fees as remitted to agency for riders"
                                  >
                                    <Check className="w-3 h-3 text-rose-600" />
                                    <span>Mark Settle</span>
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-emerald-600 font-bold">Cleared</span>
                                )}
                              </td>

                              {/* Unpaid Commission */}
                              <td className="py-3.5 px-4 text-right">
                                <div className={`font-bold text-sm ${
                                  (shop.unpaidCommission || 0) > 0 ? 'text-amber-600' : 'text-gray-400'
                                }`}>
                                  {(shop.unpaidCommission || 0).toLocaleString()} <span className="text-[10px] font-normal">RWF</span>
                                </div>
                                {(shop.unpaidCommission || 0) > 0 ? (
                                  <button
                                    onClick={() =>
                                      setSelectedShopForSettle({
                                        shop,
                                        type: 'commission',
                                        amount: shop.unpaidCommission || 0
                                      })
                                    }
                                    className="mt-1 px-2.5 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 font-extrabold rounded-lg text-[10px] transition-all cursor-pointer inline-flex items-center space-x-1 border border-amber-200"
                                    title="Mark platform commission as paid and reset"
                                  >
                                    <Check className="w-3 h-3 text-amber-600" />
                                    <span>Mark Paid</span>
                                  </button>
                                ) : (
                                  <span className="text-[10px] text-emerald-600 font-bold">Cleared</span>
                                )}
                              </td>

                              {/* Status */}
                              <td className="py-3.5 px-4 text-center">
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold inline-flex items-center space-x-1 ${
                                  shop.status === 'Active'
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-rose-100 text-rose-800'
                                }`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${
                                    shop.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                                  }`} />
                                  <span>{shop.status === 'Active' ? 'Live Active' : 'Paused / Suspended'}</span>
                                </span>
                              </td>

                              {/* Action Buttons: Pause/Resume, Delete, View */}
                              <td className="py-3.5 px-4 text-right">
                                <div className="flex items-center justify-end space-x-1.5">
                                  <button
                                    onClick={() => navigateToShop(shop.id)}
                                    className="p-1.5 bg-gray-100 hover:bg-[#EAF8F2] hover:text-[#056B4E] text-gray-700 rounded-lg text-xs transition-colors cursor-pointer"
                                    title="View Shop Public Page"
                                  >
                                    <Eye className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Set Commission Rate Button */}
                                  <button
                                    onClick={() => {
                                      setSelectedShopForCommission(shop);
                                      setCustomCommissionRateInput(shop.commissionRate !== undefined ? shop.commissionRate.toString() : deliveryRules.salesCommissionPercent.toString());
                                    }}
                                    className="p-1.5 bg-gray-100 hover:bg-[#EAF8F2] hover:text-[#056B4E] text-gray-700 rounded-lg text-xs transition-colors cursor-pointer"
                                    title="Set Custom Commission Rate for this Store"
                                  >
                                    <Percent className="w-3.5 h-3.5" />
                                  </button>

                                  {/* Pause / Resume Button */}
                                  <button
                                    onClick={() => togglePauseShop(shop.id)}
                                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 ${
                                      shop.status === 'Active'
                                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200'
                                        : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200'
                                    }`}
                                    title={shop.status === 'Active' ? 'Pause store from receiving orders' : 'Resume live store status'}
                                  >
                                    {shop.status === 'Active' ? (
                                      <>
                                        <Pause className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Pause</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-3.5 h-3.5" />
                                        <span className="hidden sm:inline">Resume</span>
                                      </>
                                    )}
                                  </button>

                                  {/* Delete Shop Button */}
                                  <button
                                    onClick={() => setShopToDelete(shop)}
                                    className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs transition-colors cursor-pointer border border-rose-200"
                                    title="Permanently Delete Shop"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* =========================================================
                  SUB-TAB 2: PENDING SHOPS & DOCUMENT VERIFICATION
                 ========================================================= */}
              {shopSubTab === 'pending' && (
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 p-3 sm:p-4 rounded-2xl flex items-start space-x-3 text-xs text-amber-900">
                    <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-extrabold text-sm text-amber-900">Store Verification Portal</h4>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        These businesses have submitted registration requests to join Kora Market. Super Admin must inspect their RDB registration certificate, Owner ID, and Physical storefront proof before approving or rejecting.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                          <tr>
                            <th className="py-3 px-3.5 font-bold">Applied Store</th>
                            <th className="py-3 px-3.5 font-bold">Owner & Phone</th>
                            <th className="py-3 px-3.5 font-bold">Location</th>
                            <th className="py-3 px-3.5 font-bold">Documents Submitted</th>
                            <th className="py-3 px-3.5 font-bold">Application Date</th>
                            <th className="py-3 px-3.5 font-bold text-right">Verification Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {shops.filter((s) => s.status === 'Pending').length === 0 ? (
                            <tr>
                              <td colSpan={6} className="py-8 text-center text-gray-400">
                                <CheckCircle2 className="w-8 h-8 mx-auto text-emerald-500 mb-2 opacity-80" />
                                <div className="font-bold text-gray-700">No pending store applications!</div>
                                <div className="text-xs text-gray-400">All registered businesses have been reviewed.</div>
                              </td>
                            </tr>
                          ) : (
                            shops
                              .filter((s) => s.status === 'Pending')
                              .map((pendingShop) => (
                                <tr key={pendingShop.id} className="hover:bg-amber-50/30 transition-colors">
                                  {/* Store */}
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center space-x-3">
                                      <ShopImage
                                        src={pendingShop.image}
                                        name={pendingShop.name}
                                        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-amber-200"
                                      />
                                      <div>
                                        <div className="font-extrabold text-gray-900 text-sm">{pendingShop.name}</div>
                                        <span className="text-[10px] text-gray-400">{pendingShop.category}</span>
                                      </div>
                                    </div>
                                  </td>

                                  {/* Owner & Phone */}
                                  <td className="py-3.5 px-4">
                                    <div className="font-bold text-gray-900">{pendingShop.ownerName || 'Applicant'}</div>
                                    <div className="text-[11px] text-[#056B4E] font-semibold">{pendingShop.phone}</div>
                                    {pendingShop.email && (
                                      <div className="text-[10px] text-gray-400">{pendingShop.email}</div>
                                    )}
                                  </td>

                                  {/* Location */}
                                  <td className="py-3.5 px-4">
                                    <div className="font-semibold text-gray-800">{pendingShop.location}</div>
                                    <div className="text-[10px] text-gray-400">{pendingShop.district} District</div>
                                  </td>

                                  {/* Documents Submitted */}
                                  <td className="py-3.5 px-4">
                                    <div className="flex items-center space-x-1.5">
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 flex items-center space-x-1">
                                        <FileText className="w-3 h-3" />
                                        <span>{pendingShop.documents?.length || 4} Official Docs</span>
                                      </span>
                                    </div>
                                  </td>

                                  {/* Date */}
                                  <td className="py-3.5 px-4 text-gray-500 text-[11px]">
                                    {pendingShop.appliedAt || '2026-11-23 09:15'}
                                  </td>

                                  {/* Review & Decision Buttons */}
                                  <td className="py-3.5 px-4 text-right">
                                    <div className="flex items-center justify-end space-x-2">
                                      <button
                                        onClick={() => setSelectedShopForDocs(pendingShop)}
                                        className="px-3 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1 shadow-xs"
                                      >
                                        <Eye className="w-3.5 h-3.5" />
                                        <span>Inspect & Verify</span>
                                      </button>

                                      <button
                                        onClick={() => {
                                          void approveShopApplication(pendingShop.id).catch((error: unknown) => {
                                            showToast(error instanceof Error ? error.message : 'Unable to approve shop.', 'error');
                                          });
                                        }}
                                        className="px-3 py-1.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 font-bold rounded-xl text-xs transition-all cursor-pointer"
                                        title="Directly Accept Store"
                                      >
                                        Accept
                                      </button>

                                      <button
                                        onClick={() => setRejectingShop(pendingShop)}
                                        className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs transition-all cursor-pointer"
                                        title="Reject Application"
                                      >
                                        Reject
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {/* =========================================================
                  SUB-TAB 3: SETTLEMENT RECORDS & AUDIT TRAIL
                 ========================================================= */}
              {shopSubTab === 'settlements' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-base text-gray-900">Settlement & Audit Trail Log</h3>
                  </div>

                  <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-200/80 shadow-xs overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                          <tr>
                            <th className="py-3 px-3.5 font-bold">Record ID & Date</th>
                            <th className="py-3 px-3.5 font-bold">Shop Name & Code</th>
                            <th className="py-3 px-3.5 font-bold">Settlement Type</th>
                            <th className="py-3 px-3.5 font-bold text-right">Amount Settled</th>
                            <th className="py-3 px-3.5 font-bold">Audited & Recorded By</th>
                            <th className="py-3 px-3.5 font-bold">Reference Note</th>
                            <th className="py-3 px-3.5 font-bold text-center">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {settlementRecords.length === 0 ? (
                            <tr>
                              <td colSpan={7} className="py-8 text-center text-gray-400">
                                No settlement records yet.
                              </td>
                            </tr>
                          ) : (
                            settlementRecords.map((record) => (
                              <tr key={record.id} className="hover:bg-gray-50/70 transition-colors">
                                <td className="py-3.5 px-4">
                                  <div className="font-extrabold text-gray-900">{record.id}</div>
                                  <div className="text-[10px] text-gray-400">{record.settledAt}</div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <div className="font-bold text-gray-900">{record.shopName}</div>
                                  <div className="text-[10px] font-bold text-[#056B4E]">{record.shopCode}</div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    record.type === 'delivery_fees'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {record.type === 'delivery_fees' ? 'Delivery Fees (To Riders)' : 'Platform Commission'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <span className="font-bold text-sm text-[#056B4E]">
                                    {record.amount.toLocaleString()} RWF
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 font-semibold text-gray-700">
                                  {record.recordedBy}
                                </td>
                                <td className="py-3.5 px-4 text-gray-500 text-[11px] max-w-xs truncate">
                                  {record.referenceNote || 'Cleared and remitted'}
                                </td>
                                <td className="py-3.5 px-4 text-center">
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 flex items-center justify-center space-x-1">
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span>{record.status}</span>
                                  </span>
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

            </div>
          )}

          {/* ====================================================
              TAB 5: ADS & PROMOTIONS (TABLE VIEW WITH ACTION TOOLS)
             ==================================================== */}
          {activeTab === 'ads' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-3">
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                    Marketplace Promotional Ads & Banners
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#EAF8F2] text-[#056B4E] border border-[#056B4E]/20">
                    {marketplaceAds.length} Campaigns
                  </span>
                </div>
                <button
                  onClick={() => setShowCreateAdModal(true)}
                  className="px-4 py-2 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs self-start sm:self-center"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Ad</span>
                </button>
              </div>

              {/* Ads Table */}
              <div className="bg-white rounded-2xl sm:rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3.5 font-bold">Banner & Campaign</th>
                        <th className="py-3 px-3.5 font-bold">Badge / Tag</th>
                        <th className="py-3 px-3.5 font-bold">Target Route</th>
                        <th className="py-3 px-3.5 font-bold text-center">Audience Clicks</th>
                        <th className="py-3 px-3.5 font-bold text-center">Status</th>
                        <th className="py-3 px-3.5 font-bold text-right">Action Tools</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {marketplaceAds.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-gray-400">
                            No promotional ad campaigns created yet.
                          </td>
                        </tr>
                      ) : (
                        marketplaceAds.map((ad) => (
                          <tr key={ad.id} className="hover:bg-gray-50/70 transition-colors">
                            {/* Banner & Campaign */}
                            <td className="py-3 px-3.5">
                              <div className="flex items-center space-x-3">
                                <img
                                  src={ad.imageUrl}
                                  alt={ad.title}
                                  className="w-16 h-10 rounded-xl object-cover ring-1 ring-gray-200 shrink-0"
                                />
                                <div className="space-y-0.5">
                                  <div className="font-extrabold text-gray-900 text-sm leading-snug">{ad.title}</div>
                                  <div className="text-[11px] text-gray-500 line-clamp-1 max-w-sm">{ad.subtitle}</div>
                                </div>
                              </div>
                            </td>

                            {/* Badge */}
                            <td className="py-3 px-3.5">
                              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFF8F4] text-[#F06522] border border-[#F06522]/30">
                                {ad.badge}
                              </span>
                            </td>

                            {/* Target Route */}
                            <td className="py-3 px-3.5">
                              <div className="font-bold text-gray-800 capitalize">{ad.targetType} Route</div>
                              <div className="text-[11px] text-gray-400 font-mono truncate max-w-[140px]">{ad.targetValue}</div>
                            </td>

                            {/* Engagements / Clicks */}
                            <td className="py-3 px-3.5 text-center">
                              <div className="font-bold text-xs text-[#056B4E] font-mono">
                                {ad.clicks.toLocaleString()}
                              </div>
                              <div className="text-[10px] text-gray-400">Total Visits</div>
                            </td>

                            {/* Status */}
                            <td className="py-3 px-3.5 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center space-x-1 ${
                                ad.active ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                              }`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${ad.active ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                                <span>{ad.active ? 'Active' : 'Disabled'}</span>
                              </span>
                            </td>

                            {/* Action Tools */}
                            <td className="py-3 px-3.5 text-right">
                              <div className="flex items-center justify-end space-x-1.5">
                                <button
                                  onClick={async () => { try { await toggleMarketplaceAd(ad.id); } catch (error) { showToast(`Unable to update promotion: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'); } }}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center space-x-1 border ${
                                    ad.active
                                      ? 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                                  }`}
                                  title={ad.active ? 'Pause Ad from marketplace' : 'Activate Ad on homepage'}
                                >
                                  {ad.active ? (
                                    <>
                                      <Pause className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Pause</span>
                                    </>
                                  ) : (
                                    <>
                                      <Play className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Enable</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  onClick={async () => { try { await deleteMarketplaceAd(ad.id); } catch (error) { showToast(`Unable to remove promotion: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'); } }}
                                  className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg text-xs transition-colors cursor-pointer border border-rose-200"
                                  title="Permanently Delete Ad Campaign"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              TAB 6: STAFF MEMBERS
             ==================================================== */}
          {activeTab === 'staff' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
                  Platform Staff & Permission Controls
                </h2>
                <button
                  onClick={() => setShowCreateStaffModal(true)}
                  className="px-4 py-2 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs self-start sm:self-center"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Create Staff Member</span>
                </button>
              </div>

              <div className="bg-white rounded-2xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-white uppercase text-[10px] font-bold tracking-wider">
                      <tr>
                        <th className="py-3 px-3.5 font-bold">Staff Member & Contact</th>
                        <th className="py-3 px-3.5 font-bold">Assigned Role</th>
                        <th className="py-3 px-3.5 font-bold">Allowed Features & Permissions</th>
                        <th className="py-3 px-3.5 font-bold text-center">Login Access</th>
                        <th className="py-3 px-3.5 font-bold">Created</th>
                        <th className="py-3 px-3.5 text-right font-bold">Action Tools</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {staffMembers.map((staff) => (
                        <tr key={staff.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-gray-900">{staff.name}</div>
                            <div className="text-[11px] text-gray-400">{staff.email} · {staff.phone}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF8F2] text-[#056B4E] border border-[#056B4E]/20">
                              {staff.role}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-xs items-center">
                              {(staff.permissions || ['overview', 'orders']).map((perm) => (
                                <span key={perm} className="px-1.5 py-0.2 rounded-md text-[9px] font-bold uppercase bg-gray-100 text-gray-700 border border-gray-200">
                                  {perm}
                                </span>
                              ))}
                              <button
                                onClick={() => {
                                  setStaffToEditPermissions(staff);
                                  setEditPermissionsList(staff.permissions || ['overview', 'orders']);
                                }}
                                className="text-[10px] text-[#056B4E] hover:underline font-bold ml-1 cursor-pointer"
                              >
                                Edit
                              </button>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center space-x-1 ${
                              staff.status === 'Active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                              {staff.status === 'Active' ? <Unlock className="w-3 h-3 text-emerald-600" /> : <Lock className="w-3 h-3 text-rose-600" />}
                              <span>{staff.status === 'Active' ? 'Active' : 'Inactive'}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-400 text-[11px]">
                            {staff.createdAt}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                onClick={async () => { try { await toggleStaffStatus(staff.id); } catch (error) { showToast(`Unable to update staff record: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'); } }}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all border ${
                                  staff.status === 'Active'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                }`}
                                title={staff.status === 'Active' ? 'Mark this directory record inactive' : 'Mark this directory record active'}
                              >
                                {staff.status === 'Active' ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              TAB 7: SETTINGS & DELIVERY RULES
             ==================================================== */}
          {activeTab === 'settings' && (
            <div className="space-y-4 sm:space-y-5">
              {/* Settings Header Card */}
              <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-[#056B4E]">
                      <Settings className="h-3.5 w-3.5" />
                      Platform configuration
                    </span>
                    {hasUnsavedRules && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                        Unsaved changes
                      </span>
                    )}
                  </div>
                  <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    System settings
                  </h2>
                  <p className="max-w-2xl text-xs leading-relaxed text-slate-500">
                    Manage support contacts, default fees, and customer policy links in organized tables. Changes sync to the marketplace database.
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[10px] font-bold">
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700 ring-1 ring-emerald-200">
                      Commission: {commissionRate || 0}%
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-700">
                      Base fee: {parsedBaseFee.toLocaleString()} RWF
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      configuredSupportCount === 3 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                    }`}>
                      Support: {configuredSupportCount}/3
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 ${
                      configuredPoliciesCount === 3 ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-100 text-slate-700'
                    }`}>
                      Policies: {configuredPoliciesCount}/3
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  {hasUnsavedRules && (
                    <button
                      type="button"
                      onClick={handleResetRules}
                      disabled={isSavingRules}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset
                    </button>
                  )}
                  <button
                    type="submit"
                    form="admin-platform-settings"
                    disabled={isSavingRules}
                    className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#056B4E] px-4 text-xs font-bold text-white shadow-sm transition hover:bg-[#03523B] cursor-pointer disabled:cursor-wait disabled:opacity-60"
                  >
                    {isSavingRules ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    {isSavingRules ? 'Saving…' : 'Save changes'}
                  </button>
                </div>
              </div>

              <form id="admin-platform-settings" onSubmit={handleSaveRules} className="space-y-4 sm:space-y-5">
                {/* Table 1: Customer & Shop Support Contacts */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#056B4E]">
                        <Phone className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Support contacts</h3>
                        <p className="text-[11px] text-slate-500">Contact details displayed to customers and merchants on help pages.</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {configuredSupportCount} / 3 configured
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="w-52 px-4 py-2.5">Channel</th>
                          <th className="px-3 py-2.5">Purpose</th>
                          <th className="w-72 px-3 py-2.5">Contact value</th>
                          <th className="w-28 px-4 py-2.5 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Call support hotline</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Primary phone line for urgent order help</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <Phone className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                              <input
                                type="text"
                                value={supportPhone}
                                onChange={(e) => setSupportPhone(e.target.value)}
                                placeholder="+250 788 999 000"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-medium text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              supportPhone.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {supportPhone.trim() ? 'Active' : 'Missing'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">WhatsApp official support</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Chat line for customer and shop inquiries</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <MessageSquare className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-emerald-600" />
                              <input
                                type="text"
                                value={supportWhatsapp}
                                onChange={(e) => setSupportWhatsapp(e.target.value)}
                                placeholder="+250 788 999 001"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-medium text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              supportWhatsapp.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {supportWhatsapp.trim() ? 'Active' : 'Missing'}
                            </span>
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Support email address</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Written tickets, receipts, and partner support</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <Mail className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-blue-500" />
                              <input
                                type="email"
                                value={supportEmail}
                                onChange={(e) => setSupportEmail(e.target.value)}
                                placeholder="support@koramarket.rw"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-xs font-medium text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              supportEmail.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {supportEmail.trim() ? 'Active' : 'Missing'}
                            </span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Table 2: Commission & Delivery Fee Tariffs */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-orange-50 text-[#F06522]">
                        <Bike className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Commission and delivery fees</h3>
                        <p className="text-[11px] text-slate-500">Shop rates and rider withdrawal commission defaults.</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold text-orange-700 ring-1 ring-orange-200">
                      5 pricing rules
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="w-56 px-4 py-2.5">Fee rule</th>
                          <th className="px-3 py-2.5">How it applies</th>
                          <th className="w-48 px-3 py-2.5">Edit value</th>
                          <th className="w-32 px-4 py-2.5 text-right">Current rate</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Default platform commission</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Applies to shops without a custom commission rate</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <input
                                type="number"
                                step="0.1"
                                min="0"
                                max="100"
                                value={commissionRate}
                                onChange={(e) => setCommissionRate(e.target.value)}
                                placeholder="e.g. 5.0"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-extrabold text-[#056B4E]">
                            {commissionRate || '0'}%
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Rider withdrawal commission</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Deducted from the rider’s requested amount when the payout is approved. Default is 2%.</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <input type="number" step="0.01" min="0" max="99.99" value={riderCommissionRate}
                                onChange={(e) => setRiderCommissionRate(e.target.value)}
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-8 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none" />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">%</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-extrabold text-[#056B4E]">{riderCommissionRate || '0'}%</td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Delivery base fee</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Base charge covering the first 1.5 km</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <input
                                type="number"
                                min="0"
                                value={baseFee}
                                onChange={(e) => setBaseFee(e.target.value)}
                                placeholder="e.g. 1500"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-11 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">RWF</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-800">
                            {parsedBaseFee.toLocaleString()} RWF
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Delivery fee per km</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Added dynamically by GPS distance beyond 1.5 km</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <input
                                type="number"
                                min="0"
                                value={ratePerKm}
                                onChange={(e) => setRatePerKm(e.target.value)}
                                placeholder="e.g. 350"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-11 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">RWF</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-800">
                            {parsedRatePerKm.toLocaleString()} RWF
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Rate per kg extra</td>
                          <td className="px-3 py-3 text-[11px] text-slate-500">Surcharge for heavier baskets per kilogram</td>
                          <td className="px-3 py-3">
                            <div className="relative">
                              <input
                                type="number"
                                min="0"
                                value={ratePerKg}
                                onChange={(e) => setRatePerKg(e.target.value)}
                                placeholder="e.g. 150"
                                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-3 pr-11 text-xs font-bold text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                              />
                              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">RWF</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right font-mono font-extrabold text-slate-800">
                            {parsedRatePerKg.toLocaleString()} RWF
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  {/* Live Fee Example Footer */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[11px] text-slate-600 sm:px-5">
                    <span>
                      Quick example for a <strong>3 km</strong> trip with a <strong>2 kg</strong> basket:
                      {' '}Base ({parsedBaseFee.toLocaleString()}) + 1.5 km ({Math.round(parsedRatePerKm * 1.5).toLocaleString()}) + 2 kg ({Math.round(parsedRatePerKg * 2).toLocaleString()})
                    </span>
                    <span className="font-mono font-extrabold text-[#056B4E]">
                      = {sampleDeliveryFee.toLocaleString()} RWF
                    </span>
                  </div>
                </div>

                {/* Table 3: Legal Terms, Privacy Policy & Documentation */}
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3 sm:px-5">
                    <div className="flex items-center gap-2.5">
                      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-violet-50 text-violet-700">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">Customer policies</h3>
                        <p className="text-[11px] text-slate-500">Public URLs for terms, privacy, and return/refund policies.</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                      {configuredPoliciesCount} / 3 linked
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-xs">
                      <thead className="bg-gradient-to-r from-[#0A2E23] to-[#056B4E] text-[10px] font-bold uppercase tracking-wider text-white">
                        <tr>
                          <th className="w-52 px-4 py-2.5">Policy document</th>
                          <th className="px-3 py-2.5">Public URL</th>
                          <th className="w-28 px-3 py-2.5 text-center">Status</th>
                          <th className="w-28 px-4 py-2.5 text-right">Preview</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Terms & conditions</td>
                          <td className="px-3 py-3">
                            <input
                              type="url"
                              value={termsUrl}
                              onChange={(e) => setTermsUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              termsUrl.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {termsUrl.trim() ? 'Linked' : 'Empty'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {termsUrl.trim() ? (
                              <a
                                href={termsUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#056B4E] transition hover:bg-emerald-50"
                              >
                                <span>Open</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-300">—</span>
                            )}
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Privacy policy</td>
                          <td className="px-3 py-3">
                            <input
                              type="url"
                              value={privacyUrl}
                              onChange={(e) => setPrivacyUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              privacyUrl.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {privacyUrl.trim() ? 'Linked' : 'Empty'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {privacyUrl.trim() ? (
                              <a
                                href={privacyUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#056B4E] transition hover:bg-emerald-50"
                              >
                                <span>Open</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-300">—</span>
                            )}
                          </td>
                        </tr>

                        <tr className="transition-colors hover:bg-emerald-50/30">
                          <td className="px-4 py-3 font-bold text-slate-900">Return & refund policy</td>
                          <td className="px-3 py-3">
                            <input
                              type="url"
                              value={refundPolicyUrl}
                              onChange={(e) => setRefundPolicyUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-800 focus:border-[#056B4E] focus:bg-white focus:outline-none"
                            />
                          </td>
                          <td className="px-3 py-3 text-center">
                            <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                              refundPolicyUrl.trim() ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}>
                              {refundPolicyUrl.trim() ? 'Linked' : 'Empty'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            {refundPolicyUrl.trim() ? (
                              <a
                                href={refundPolicyUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#056B4E] transition hover:bg-emerald-50"
                              >
                                <span>Open</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-slate-300">—</span>
                            )}
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Rider application agreement</h3>
                      <p className="mt-1 text-xs text-slate-600">Upload a PDF riders must open and accept before submitting. Maximum 10 MB.</p>
                      {deliveryRules.riderAgreementUrl && <a href={deliveryRules.riderAgreementUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#056B4E] hover:underline">View current agreement <ExternalLink className="h-3 w-3" /></a>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input type="file" accept="application/pdf,.pdf" onChange={(event) => setRiderAgreementFile(event.target.files?.[0] || null)} className="max-w-full text-xs" />
                      <button type="button" disabled={!riderAgreementFile || isUploadingRiderAgreement} onClick={() => void handleUploadRiderAgreement()} className="rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{isUploadingRiderAgreement ? 'Uploading…' : 'Upload agreement'}</button>
                    </div>
                  </div>
                </div>

                <div className="mt-4 rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Kora Rider Android app</h3>
                      <p className="mt-1 text-xs text-slate-600">Upload the latest APK. Only approved riders can download it from their account.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <input type="file" accept=".apk,application/vnd.android.package-archive" onChange={(event) => setRiderAppFile(event.target.files?.[0] || null)} className="max-w-full text-xs" />
                      <button type="button" disabled={!riderAppFile || isUploadingRiderApp} onClick={() => void handleUploadRiderApp()} className="rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white disabled:opacity-50">{isUploadingRiderApp ? 'Publishing…' : 'Publish APK'}</button>
                    </div>
                  </div>
                </div>

                {/* Bottom Save Footer Bar */}
                <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-5">
                  <div className="text-xs text-slate-500">
                    {hasUnsavedRules ? (
                      <span className="font-semibold text-amber-700">You have unsaved platform settings. Save to apply them live.</span>
                    ) : (
                      <span>All platform settings are saved and synced with the database.</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {hasUnsavedRules && (
                      <button
                        type="button"
                        onClick={handleResetRules}
                        disabled={isSavingRules}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-600 transition hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Discard
                      </button>
                    )}
                    <button
                      type="submit"
                      disabled={isSavingRules}
                      className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#056B4E] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#03523B] cursor-pointer disabled:cursor-wait disabled:opacity-60"
                    >
                      {isSavingRules ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                      {isSavingRules ? 'Saving settings…' : 'Save all settings'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

        </div>
      </div>

      {/* ========================================================
          MODAL 1: SUPER ADMIN DEEP ORDER INSPECTION MODAL
          Includes 3-Way Communication Card, Map link, Manual Rider Assignment
         ======================================================== */}
      {selectedOrderDetails && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedOrderDetails(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base sm:text-lg font-bold text-gray-900">
                    Order #{selectedOrderDetails.orderNumber.replace('#KORA-', '')}
                  </h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedOrderDetails.status === 'Delivered'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedOrderDetails.status}
                  </span>
                </div>
                <p className="text-gray-400 text-[11px]">Placed {selectedOrderDetails.placedTime}</p>
              </div>
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Notice: Status is managed by merchant and rider */}
            <div className="p-2.5 bg-blue-50/80 rounded-2xl border border-blue-200/60 flex items-center space-x-2 text-[11px] text-blue-900">
              <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0" />
              <span>
                <strong>Super Admin Policy:</strong> You can inspect status, review uploaded payment proof, and assign/unassign riders. Core delivery fulfillment status is updated directly by the shop and dispatched rider.
              </span>
            </div>

            {/* 3-WAY COMMUNICATION CARDS (CLIENT, SHOP, RIDER) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              
              {/* Client Card */}
              <div className="p-3 bg-gray-50 rounded-2xl space-y-2 border border-gray-100">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase text-gray-400">1. Client</span>
                  <span className="text-[9px] font-bold bg-emerald-100 text-emerald-800 px-1.5 py-0.2 rounded-full">Buyer</span>
                </div>
                <div>
                  <div className="font-extrabold text-gray-900">{selectedOrderDetails.customerName}</div>
                  <div className="text-[11px] text-gray-600">{selectedOrderDetails.customerPhone}</div>
                </div>
                <div className="space-y-1 pt-1">
                  <a
                    href={`tel:${selectedOrderDetails.customerPhone}`}
                    className="w-full py-1.5 bg-[#056B4E] text-white font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call Client</span>
                  </a>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(selectedOrderDetails.deliveryAddress)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-1.5 bg-white border border-gray-200 text-gray-700 hover:text-[#056B4E] font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                  >
                    <MapPin className="w-3 h-3 text-[#056B4E]" />
                    <span>Live Map</span>
                  </a>
                </div>
              </div>

              {/* Shop Card */}
              <div className="p-3 bg-gray-50 rounded-2xl space-y-2 border border-gray-100">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase text-gray-400">2. Shop</span>
                  <span className="text-[9px] font-bold bg-sky-100 text-sky-800 px-1.5 py-0.2 rounded-full">Merchant</span>
                </div>
                <div>
                  <div className="font-extrabold text-gray-900">{selectedOrderDetails.shopName}</div>
                  <div className="text-[11px] text-gray-600">{shops.find((shop) => shop.id === selectedOrderDetails.shopId)?.location || 'Location not provided'}</div>
                </div>
                <div className="space-y-1 pt-1">
                  <a
                    href={`tel:${shops.find((shop) => shop.id === selectedOrderDetails.shopId)?.phone || ''}`}
                    className="w-full py-1.5 bg-[#056B4E] text-white font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                  >
                    <Phone className="w-3 h-3" />
                    <span>{shops.find((shop) => shop.id === selectedOrderDetails.shopId)?.phone ? 'Call Shop' : 'Shop phone not provided'}</span>
                  </a>
                  <button
                    onClick={() => navigateToShop(selectedOrderDetails.shopId)}
                    className="w-full py-1.5 bg-white border border-gray-200 text-gray-700 hover:text-[#056B4E] font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px] cursor-pointer"
                  >
                    <Store className="w-3 h-3" />
                    <span>Shop Page</span>
                  </button>
                </div>
              </div>

              {/* Rider Card */}
              <div className="p-3 bg-gray-50 rounded-2xl space-y-2 border border-gray-100">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase text-gray-400">3. Rider</span>
                  <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded-full">Courier</span>
                </div>
                <div>
                  <div className="font-extrabold text-gray-900">
                    {selectedOrderDetails.rider ? selectedOrderDetails.rider.name : 'Not Assigned Yet'}
                  </div>
                  <div className="text-[11px] text-gray-600">
                    {selectedOrderDetails.rider ? selectedOrderDetails.rider.motorcyclePlate : 'Pending dispatch'}
                  </div>
                </div>
                <div className="space-y-1 pt-1">
                  {selectedOrderDetails.rider ? (
                    <a
                      href={`tel:${selectedOrderDetails.rider.phone}`}
                      className="w-full py-1.5 bg-amber-600 text-white font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Call Rider</span>
                    </a>
                  ) : (
                    <div className="text-[10px] text-amber-700 bg-amber-50 p-1.5 rounded-xl text-center font-bold">
                      Use selector below
                    </div>
                  )}
                  {selectedOrderDetails.rider && (
                    <button
                      onClick={() => {
                        removeRiderFromOrder(selectedOrderDetails.id);
                        setSelectedOrderDetails((prev) => prev ? { ...prev, rider: undefined } : null);
                      }}
                      className="w-full py-1.5 bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold rounded-xl text-[11px] cursor-pointer"
                    >
                      Unassign Rider
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* MANUAL RIDER ASSIGNMENT SECTION */}
            <div className="p-3.5 bg-[#EAF8F2]/50 border border-[#056B4E]/20 rounded-2xl space-y-2">
              <div className="flex items-center space-x-1.5">
                <Bike className="w-4 h-4 text-[#056B4E]" />
                <span className="font-extrabold text-gray-900 text-xs">
                  {selectedOrderDetails.rider ? 'Reassign Order to Another Rider' : 'Manually Assign Order to Live Rider'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <select
                  value={selectedRiderToAssign}
                  onChange={(e) => setSelectedRiderToAssign(e.target.value)}
                  className="w-full sm:flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#056B4E]"
                >
                  <option value="">-- Choose available rider --</option>
                  {riders.filter((r) => r.applicationStatus === 'Approved').map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.motorcyclePlate}) · {r.status}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => {
                    if (!selectedRiderToAssign) {
                      showToast('Please select a rider to assign', 'error');
                      return;
                    }
                    void assignRiderToOrder(selectedOrderDetails.id, selectedRiderToAssign)
                      .then(() => {
                        const assigned = riders.find((r) => r.id === selectedRiderToAssign);
                        setSelectedOrderDetails((prev) => prev ? { ...prev, rider: assigned } : null);
                        setSelectedRiderToAssign('');
                      })
                      .catch((error: unknown) => showToast(
                        error instanceof Error ? `Unable to assign rider: ${error.message}` : 'Unable to assign rider.',
                        'error'
                      ));
                  }}
                  className="w-full sm:w-auto px-4 py-2 bg-[#056B4E] hover:bg-[#028090] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shrink-0"
                >
                  Assign Rider
                </button>
              </div>
            </div>

            {/* ORDER ITEMS LIST */}
            <div className="space-y-2">
              <span className="text-[10px] font-extrabold uppercase text-gray-400">Products Ordered</span>
              <div className="divide-y divide-gray-100 border border-gray-100 rounded-2xl p-2 bg-gray-50/50">
                {selectedOrderDetails.items.map((it, idx) => (
                  <div key={idx} className="py-1.5 flex justify-between items-center text-xs">
                    <div>
                      <span className="font-bold text-gray-900">{it.product.name}</span>
                      <span className="text-gray-400 text-[11px] ml-1.5">x{it.quantity}</span>
                    </div>
                    <span className="font-extrabold text-gray-800">
                      {(it.price * it.quantity).toLocaleString()} RWF
                    </span>
                  </div>
                ))}
                <div className="pt-2 flex justify-between font-bold text-gray-900 text-xs">
                  <span>Grand Total (incl. delivery):</span>
                  <span className="text-[#056B4E]">{selectedOrderDetails.totalPrice.toLocaleString()} RWF</span>
                </div>
              </div>
            </div>

            {/* PAYMENT PROOF INSPECTION */}
            <div className="p-3 bg-gray-50 rounded-2xl space-y-2.5">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-gray-400 text-[10px] font-extrabold uppercase block">Payment Status</span>
                  <span className="font-bold text-gray-900 text-xs">
                    {selectedOrderDetails.paymentStatus} with uploaded proof
                  </span>
                </div>
                {selectedOrderDetails.paymentProofUrl ? (
                  <button
                    onClick={async () => {
                      const signedUrl = await getSignedProofUrl(selectedOrderDetails.paymentProofUrl!);
                      setProofPreviewUrl(signedUrl);
                    }}
                    className="px-3 py-1.5 bg-[#056B4E] text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Inspect Proof</span>
                  </button>
                ) : (
                  <span className="text-gray-400 text-[11px]">No proof uploaded yet</span>
                )}
              </div>

              {selectedOrderDetails.paymentStatus !== 'Paid' && (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={() => {
                      markOrderPaid(selectedOrderDetails.id);
                      setSelectedOrderDetails({ ...selectedOrderDetails, paymentStatus: 'Paid' });
                    }}
                    className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center justify-center space-x-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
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
          </div>
        </div>
      )}

      {selectedRiderApplication && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4"
          onClick={() => setSelectedRiderApplication(null)}
        >
          <section
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-bold text-gray-900">{selectedRiderApplication.name}</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {selectedRiderApplication.phone} · {selectedRiderApplication.motorcyclePlate}
                </p>
                <p className="text-xs text-gray-500">National ID: {selectedRiderApplication.nationalIdNumber}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRiderApplication(null)}
                className="rounded-full p-2 text-gray-400 hover:bg-gray-100"
                aria-label="Close rider application"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-2">
              {selectedRiderApplication.documents.map((document) => (
                <button
                  type="button"
                  key={document.type}
                  onClick={() => {
                    void openRiderApplicationDocument(document.storagePath).catch((error: unknown) => {
                      showToast(error instanceof Error ? error.message : 'Unable to open rider document.', 'error');
                    });
                  }}
                  className="flex w-full items-center justify-between rounded-xl border border-gray-200 p-3 text-left text-sm font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <span>{document.type.replaceAll('_', ' ')}</span>
                  <span className="text-xs font-bold text-[#056B4E]">Open secure document</span>
                </button>
              ))}
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const reason = window.prompt('Reason for rejecting this rider application:');
                  if (reason === null) return;
                  void reviewRiderApplication(selectedRiderApplication.id, false, reason)
                    .then(() => setSelectedRiderApplication(null))
                    .catch((error: unknown) => {
                      showToast(error instanceof Error ? error.message : 'Unable to reject rider.', 'error');
                    });
                }}
                className="rounded-xl bg-rose-50 px-4 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                Reject
              </button>
              <button
                type="button"
                onClick={() => {
                  void reviewRiderApplication(selectedRiderApplication.id, true)
                    .then(() => setSelectedRiderApplication(null))
                    .catch((error: unknown) => {
                      showToast(error instanceof Error ? error.message : 'Unable to approve rider.', 'error');
                    });
                }}
                className="rounded-xl bg-[#056B4E] px-4 py-2 text-xs font-bold text-white hover:bg-[#03523B]"
              >
                Approve rider
              </button>
            </div>
          </section>
        </div>
      )}

      {/* ========================================================
          MODAL 2: RIDER DOCUMENTS INSPECTION MODAL
         ======================================================== */}
      {selectedRiderForDocs && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedRiderForDocs(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-bold text-gray-900">{selectedRiderForDocs.name}</h3>
                <p className="text-gray-500 text-[11px]">
                  Plate: <strong>{selectedRiderForDocs.motorcyclePlate}</strong> · Phone: {selectedRiderForDocs.phone}
                </p>
              </div>
              <button
                onClick={() => setSelectedRiderForDocs(null)}
                className="p-1.5 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <span className="text-[10px] font-extrabold uppercase text-gray-400">
                Submitted Official Documents ({selectedRiderForDocs.documents?.length || 0})
              </span>

              {selectedRiderForDocs.documents?.map((doc, idx) => (
                <div key={idx} className="p-3 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-extrabold text-gray-900">{doc.title}</div>
                      <div className="text-[10px] text-gray-500 font-mono">Doc #: {doc.documentNumber}</div>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      doc.status === 'Verified' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {doc.status}
                    </span>
                  </div>

                  <div className="relative h-28 bg-gray-200 rounded-xl overflow-hidden cursor-pointer" onClick={() => setProofPreviewUrl(doc.fileUrl)}>
                    <img src={doc.fileUrl} alt={doc.title} className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center text-white font-bold text-xs">
                      Click to Enlarge Document
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              {selectedRiderForDocs.applicationStatus === 'Pending' && (
                <>
                  <button
                    onClick={() => {
                      approveRiderApplication(selectedRiderForDocs.id);
                      setSelectedRiderForDocs(null);
                    }}
                    className="px-4 py-2 bg-[#056B4E] text-white font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Approve Application
                  </button>
                  <button
                    onClick={() => {
                      rejectRiderApplication(selectedRiderForDocs.id);
                      setSelectedRiderForDocs(null);
                    }}
                    className="px-4 py-2 bg-rose-50 text-rose-600 font-bold rounded-xl text-xs cursor-pointer"
                  >
                    Reject
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 3: WITHDRAWAL APPROVAL MODAL
         ======================================================== */}
      {selectedWithdrawalToApprove && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedWithdrawalToApprove(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <CreditCard className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-extrabold text-gray-900">Approve MoMo Payout</h3>
              </div>
              <button
                onClick={() => setSelectedWithdrawalToApprove(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">MTN MoMo Transaction Reference</label>
                <input
                  type="text"
                  value={withdrawalTxRef}
                  onChange={(e) => setWithdrawalTxRef(e.target.value)}
                  placeholder="e.g. MTN-RW-901842"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-mono text-xs"
                />
              </div>

              {(() => {
                const request = riderWithdrawals.find((item) => item.id === selectedWithdrawalToApprove);
                return request ? <p className="rounded-xl bg-amber-50 p-3 text-amber-900">Transfer <strong>{request.payoutAmount.toLocaleString()} RWF</strong> to the rider. Gross request: {request.amount.toLocaleString()} RWF; commission: {request.commissionAmount.toLocaleString()} RWF ({request.commissionRatePercent}%). Enter the real transaction reference after the transfer.</p> : null;
              })()}
            </div>

            <button
              onClick={() => {
                if (!withdrawalTxRef.trim()) {
                  showToast('Enter the real MoMo transaction reference after sending the transfer.', 'error');
                  return;
                }
                void approveRiderWithdrawal(selectedWithdrawalToApprove, undefined, withdrawalTxRef).then(() => setSelectedWithdrawalToApprove(null));
              }}
              className="w-full py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer"
            >
              Confirm Payout & Deduct Balance
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 4: CREATE NEW STAFF MEMBER
         ======================================================== */}
      {showCreateStaffModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setShowCreateStaffModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <UserPlus className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-extrabold text-gray-900">Add New Staff Member</h3>
              </div>
              <button
                onClick={() => setShowCreateStaffModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateStaff} className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Diane Karasira"
                  value={newStaffName}
                  onChange={(e) => setNewStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. diane@marketplace.rw"
                  value={newStaffEmail}
                  onChange={(e) => setNewStaffEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
                <input
                  type="text"
                  placeholder="e.g. +250 788 123 456"
                  value={newStaffPhone}
                  onChange={(e) => setNewStaffPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Role / Department</label>
                <select
                  value={newStaffRole}
                  onChange={(e) => setNewStaffRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                >
                  <option value="Dispatcher">Dispatcher (Order Assignment)</option>
                  <option value="Support Agent">Support Agent (Disputes & Inquiries)</option>
                  <option value="Finance Auditor">Finance Auditor (MoMo Reconciliations)</option>
                  <option value="Operations Lead">Operations Lead</option>
                  <option value="Super Admin">Super Admin</option>
                </select>
              </div>

              {/* Feature Permissions / Access Controls */}
              <div className="pt-1">
                <label className="block font-semibold text-gray-700 mb-1.5">
                  Allowed System Features & Access
                </label>
                <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                  {[
                    { id: 'overview', label: 'Overview & KPIs' },
                    { id: 'orders', label: 'Orders & Dispatch' },
                    { id: 'riders', label: 'Riders & Payouts' },
                    { id: 'shops', label: 'Shops & Moderation' },
                    { id: 'finance', label: 'Finance & Wallets' },
                    { id: 'ads', label: 'Ads & Banners' },
                    { id: 'staff', label: 'Staff Roster' },
                    { id: 'settings', label: 'Delivery Rules' }
                  ].map((feat) => (
                    <label key={feat.id} className="flex items-center space-x-2 text-[11px] font-medium text-gray-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newStaffPermissions.includes(feat.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setNewStaffPermissions([...newStaffPermissions, feat.id]);
                          } else {
                            setNewStaffPermissions(newStaffPermissions.filter((p) => p !== feat.id));
                          }
                        }}
                        className="rounded border-gray-300 text-[#056B4E] focus:ring-[#056B4E]"
                      />
                      <span>{feat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer mt-2"
              >
                Create Staff Account
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 5: CREATE NEW AD PROMOTION
         ======================================================== */}
      {showCreateAdModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setShowCreateAdModal(false)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <Megaphone className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-extrabold text-gray-900">Create Promotion Banner</h3>
              </div>
              <button
                onClick={() => setShowCreateAdModal(false)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAd} className="space-y-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Banner Headline</label>
                <input
                  type="text"
                  required
                  placeholder="Offer headline"
                  value={newAdTitle}
                  onChange={(e) => setNewAdTitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Subtitle</label>
                <input
                  type="text"
                  placeholder="e.g. Free delivery on orders over 15,000 RWF"
                  value={newAdSubtitle}
                  onChange={(e) => setNewAdSubtitle(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Badge Tag</label>
                <input
                  type="text"
                  placeholder="e.g. Flash Deal"
                  value={newAdBadge}
                  onChange={(e) => setNewAdBadge(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-gray-700">Banner Image (Device Upload / Camera)</label>
                  <span className="text-[10px] text-[#056B4E] font-bold">Device Upload Supported</span>
                </div>

                <input
                  type="file"
                  ref={adImageFileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setNewAdImageUrl(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => adImageFileInputRef.current?.click()}
                  className="w-full mb-2 py-2 px-3 bg-[#EAF8F2] hover:bg-[#D1EFE3] text-[#056B4E] border border-[#056B4E]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Choose Ad Banner from Device</span>
                </button>

                <input
                  type="text"
                  placeholder="Or paste banner image URL (https://...)"
                  value={newAdImageUrl}
                  onChange={(e) => setNewAdImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-xs"
                />

                {newAdImageUrl && (
                  <div className="mt-2 h-20 rounded-xl overflow-hidden bg-gray-100 border border-gray-200">
                    <img src={newAdImageUrl} alt="Ad Banner Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Type</label>
                  <select
                    value={newAdTargetType}
                    onChange={(e) => setNewAdTargetType(e.target.value as any)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                  >
                    <option value="category">Category</option>
                    <option value="shop">Specific Shop</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Target Value</label>
                  <input
                    type="text"
                    placeholder="e.g. Groceries or shop ID"
                    value={newAdTargetValue}
                    onChange={(e) => setNewAdTargetValue(e.target.value)}
                    className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer mt-2"
              >
                Publish Promotion
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 6: FULLSCREEN PROOF PREVIEW
         ======================================================== */}
      {proofPreviewUrl && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setProofPreviewUrl(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-4 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <span className="font-extrabold text-gray-900 text-xs">Payment Proof Verification</span>
              <button onClick={() => setProofPreviewUrl(null)} className="p-1 rounded-full hover:bg-gray-100 cursor-pointer">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>
            <div className="rounded-2xl overflow-hidden max-h-[65vh] flex items-center justify-center bg-black/5">
              <img src={proofPreviewUrl} alt="Proof" className="w-full h-auto object-contain max-h-[65vh]" />
            </div>
            <button
              onClick={() => setProofPreviewUrl(null)}
              className="w-full py-2.5 bg-[#056B4E] text-white font-bold rounded-xl text-xs cursor-pointer"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 7: SHOP LOCATION & GPS DETAILS MODAL
         ======================================================== */}
      {selectedShopForLocation && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedShopForLocation(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-[#EAF8F2] text-[#056B4E] flex items-center justify-center font-bold">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">{selectedShopForLocation.name}</h3>
                  <span className="text-[11px] text-gray-400 font-bold">
                    {selectedShopForLocation.code || 'SHP-' + selectedShopForLocation.id.slice(-3).toUpperCase()} · Location Details
                  </span>
                </div>
              </div>
              <button onClick={() => setSelectedShopForLocation(null)} className="p-1 rounded-full hover:bg-gray-100 text-gray-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-50 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-gray-400 uppercase">Province / City</span>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {selectedShopForLocation.locationDetails?.province || selectedShopForLocation.district}
                  </div>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-gray-400 uppercase">District</span>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {selectedShopForLocation.district || selectedShopForLocation.location}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 bg-gray-50 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-gray-400 uppercase">Sector</span>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {selectedShopForLocation.locationDetails?.sector || 'Not provided'}
                  </div>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-gray-400 uppercase">Cell</span>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {selectedShopForLocation.locationDetails?.cell || 'Not provided'}
                  </div>
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] font-extrabold text-gray-400 uppercase">Street & Building Address</span>
                <div className="font-bold text-gray-900 mt-0.5">
                  {selectedShopForLocation.locationDetails?.street || selectedShopForLocation.location}
                </div>
              </div>

              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] font-extrabold text-gray-400 uppercase">Prominent Landmark</span>
                <div className="font-bold text-gray-800 mt-0.5">
                  {selectedShopForLocation.locationDetails?.landmark || 'Near Main Commercial Market Center'}
                </div>
              </div>

              <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-extrabold text-[#056B4E] uppercase">GPS Coordinates</span>
                  <div className="font-mono font-bold text-gray-900 text-xs">
                    {selectedShopForLocation.locationDetails?.gpsCoordinates || '-1.4989, 29.6345'}
                  </div>
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    selectedShopForLocation.locationDetails?.gpsCoordinates || selectedShopForLocation.location + ', Rwanda'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs flex items-center space-x-1"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Open in Maps</span>
                </a>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={() => setSelectedShopForLocation(null)}
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Close Location Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 8: SETTLEMENT / CLEAR BALANCE MODAL (DELIVERY FEES OR COMMISSION)
         ======================================================== */}
      {selectedShopForSettle && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedShopForSettle(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold ${
                  selectedShopForSettle.type === 'delivery_fees' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                }`}>
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-gray-900">
                    {selectedShopForSettle.type === 'delivery_fees' ? 'Settle Delivery Fees' : 'Settle Platform Commission'}
                  </h3>
                  <p className="text-gray-400 text-[11px]">Audit Settlement & Clear Balance</p>
                </div>
              </div>
              <button onClick={() => setSelectedShopForSettle(null)} className="p-1 rounded-full hover:bg-gray-100 text-gray-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 bg-gray-50 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-semibold">Store:</span>
                <span className="font-extrabold text-gray-900">{selectedShopForSettle.shop.name}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-semibold">Shop ID:</span>
                <span className="font-mono font-bold text-[#056B4E]">{selectedShopForSettle.shop.code || selectedShopForSettle.shop.id}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-semibold">Settlement Category:</span>
                <span className="font-bold text-gray-800">
                  {selectedShopForSettle.type === 'delivery_fees' ? 'Delivery Fees (Remittance to Riders)' : 'Platform Commission Owed'}
                </span>
              </div>
              <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                <span className="text-xs font-bold text-gray-700">Amount Being Settled:</span>
                <span className="text-lg font-bold text-[#056B4E]">
                  {selectedShopForSettle.amount.toLocaleString()} RWF
                </span>
              </div>
            </div>

            <div className="p-3 bg-emerald-50 rounded-2xl border border-emerald-100 text-[11px] text-emerald-800">
              <p>
                <strong>System Action:</strong> Confirming this will mark the {selectedShopForSettle.amount.toLocaleString()} RWF balance as <strong>PAID</strong>, reset the store's balance back to <strong>0 RWF</strong> to start fresh, and generate a permanent audit trail record showing the exact timestamp and auditor name.
              </p>
            </div>

            <div className="space-y-1">
              <label className="block text-gray-700 font-bold text-xs">Auditor Reference / Transaction Note (Optional)</label>
              <input
                type="text"
                value={settleNote}
                onChange={(e) => setSettleNote(e.target.value)}
                placeholder="e.g. Remitted with uploaded proof bulk transfer Tx #982310"
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-[#056B4E]"
              />
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setSelectedShopForSettle(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  void settleShopBalance(
                    selectedShopForSettle.shop.id,
                    selectedShopForSettle.type,
                    selectedShopForSettle.amount,
                    settleNote
                  ).then(() => {
                    setSelectedShopForSettle(null);
                    setSettleNote('');
                  }).catch((error) => showToast(`Unable to record settlement: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'));
                }}
                className="flex-1 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Confirm & Mark as Paid</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 9: INSPECT PENDING SHOP APPLICATION & DOCUMENTS
         ======================================================== */}
      {selectedShopForDocs && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedShopForDocs(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <img
                  src={selectedShopForDocs.image}
                  alt={selectedShopForDocs.name}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-amber-300 shrink-0"
                />
                <div>
                  <div className="flex items-center space-x-2">
                    <h3 className="text-base font-bold text-gray-900">{selectedShopForDocs.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      Pending Application
                    </span>
                  </div>
                  <p className="text-gray-500 text-[11px]">
                    Contact: <strong>{selectedShopForDocs.email || 'Not provided'}</strong> · Phone: {selectedShopForDocs.phone} · Category: {selectedShopForDocs.category}
                  </p>
                </div>
              </div>
              <button onClick={() => setSelectedShopForDocs(null)} className="p-1 rounded-full hover:bg-gray-100 text-gray-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Application Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Physical Location</span>
                <div className="font-extrabold text-gray-900 mt-0.5">{selectedShopForDocs.location}</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Payment setup</span>
                <div className="font-extrabold text-gray-900 mt-0.5">Receipt proof required</div>
              </div>
              <div className="p-3 bg-gray-50 rounded-2xl">
                <span className="text-[10px] font-bold text-gray-400 uppercase">Initial Items Count</span>
                <div className="font-extrabold text-gray-900 mt-0.5">{selectedShopForDocs.productsCount} catalog items</div>
              </div>
            </div>

            {/* Submitted Official Documents & Proofs */}
            <div className="space-y-2 pt-1">
              <h4 className="font-extrabold text-sm text-gray-900 flex items-center space-x-1.5">
                <FileCheck className="w-4 h-4 text-[#056B4E]" />
                <span>Submitted Registration Documents ({shopApplicationDocuments.length})</span>
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {shopApplicationDocuments.map((doc) => (
                  <div key={doc.id} className="p-3 border border-gray-200 rounded-2xl flex items-center justify-between gap-2 hover:border-[#056B4E] transition-all bg-white">
                    <div className="flex items-center space-x-2.5 truncate">
                      <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#056B4E] flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="truncate">
                        <div className="font-bold text-gray-900 truncate text-[11px]">{doc.title}</div>
                        <div className="text-[10px] text-emerald-600 font-semibold flex items-center space-x-1">
                          <Check className="w-3 h-3" />
                          <span>{doc.verified ? 'Verified' : 'Awaiting review'}</span>
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => window.open(doc.fileUrl, '_blank', 'noopener,noreferrer')}
                      className="px-2.5 py-1 bg-gray-100 hover:bg-[#EAF8F2] hover:text-[#056B4E] text-gray-700 font-bold rounded-lg text-[10px] transition-colors cursor-pointer shrink-0"
                    >
                      View
                    </button>
                  </div>
                ))}
                {shopApplicationDocuments.length === 0 && (
                  <p className="text-xs text-gray-500 sm:col-span-2">
                    {shopApplicationDocumentsError
                      ? `Unable to load documents: ${shopApplicationDocumentsError}`
                      : 'No application documents were returned. Confirm the application schema and document access policies are installed.'}
                  </p>
                )}
              </div>
            </div>

            {/* Decision Actions */}
            <div className="border-t border-gray-100 pt-3 flex items-center justify-end space-x-2.5">
              <button
                onClick={() => {
                  setRejectingShop(selectedShopForDocs);
                  setSelectedShopForDocs(null);
                }}
                className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold rounded-xl text-xs transition-colors cursor-pointer flex items-center space-x-1.5"
              >
                <X className="w-4 h-4" />
                <span>Reject Application</span>
              </button>

              <button
                onClick={() => {
                  void approveShopApplication(selectedShopForDocs.id)
                    .then(() => setSelectedShopForDocs(null))
                    .catch((error: unknown) => {
                      showToast(error instanceof Error ? error.message : 'Unable to approve shop.', 'error');
                    });
                }}
                className="px-5 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer flex items-center space-x-1.5"
              >
                <Check className="w-4 h-4" />
                <span>Accept & Activate Store</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 10: REJECT SHOP APPLICATION WITH FEEDBACK
         ======================================================== */}
      {rejectingShop && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setRejectingShop(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-2 text-rose-600 pb-2 border-b border-gray-100">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-gray-900">Reject Application: {rejectingShop.name}</h3>
            </div>

            <p className="text-gray-600 text-xs">
              Please specify the reason for rejection so the merchant can fix their documents or physical storefront details:
            </p>

            <div className="space-y-1">
              <label className="block text-gray-700 font-bold text-xs">Rejection Feedback / Reason</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g. RDB registration certificate missing active domestic company stamp, or storefront address unverified..."
                rows={3}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setRejectingShop(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  void rejectShopApplication(rejectingShop.id, rejectionReason || 'Requirements not met')
                    .then(() => {
                      setRejectingShop(null);
                      setRejectionReason('');
                    })
                    .catch((error: unknown) => {
                      showToast(error instanceof Error ? error.message : 'Unable to reject shop.', 'error');
                    });
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                Confirm Rejection
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 11: DELETE SHOP CONFIRMATION
         ======================================================== */}
      {shopToDelete && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setShopToDelete(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-2 text-rose-600 pb-2 border-b border-gray-100">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-bold text-gray-900">Delete Shop Permanently</h3>
            </div>

            <p className="text-gray-600 text-xs leading-relaxed">
              Are you sure you want to permanently remove <strong>{shopToDelete.name}</strong> ({shopToDelete.code || shopToDelete.id}) from the platform? This cannot be undone.
            </p>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setShopToDelete(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteShop(shopToDelete.id);
                  setShopToDelete(null);
                }}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center space-x-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Store</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 12: SET SHOP CUSTOM COMMISSION RATE
         ======================================================== */}
      {selectedShopForCommission && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setSelectedShopForCommission(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <Percent className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-bold text-gray-900">Custom Commission Rate</h3>
              </div>
              <button
                onClick={() => setSelectedShopForCommission(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 rounded-2xl space-y-1">
              <div className="font-extrabold text-sm text-gray-900">{selectedShopForCommission.name}</div>
              <div className="text-[11px] text-gray-500">
                Code: <strong>{selectedShopForCommission.code || selectedShopForCommission.id}</strong> · Default Platform Rate: <strong>{deliveryRules.salesCommissionPercent}%</strong>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block font-semibold text-gray-700 text-xs">
                Store-Specific Commission Percentage (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  max="50"
                  value={customCommissionRateInput}
                  onChange={(e) => setCustomCommissionRateInput(e.target.value)}
                  placeholder="e.g. 7.5"
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-bold text-[#056B4E] outline-none focus:border-[#056B4E]"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 font-bold text-gray-400">%</span>
              </div>
              <p className="text-[10px] text-gray-400">
                This store will be charged this specific commission on order items instead of the default rate.
              </p>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCustomCommissionRateInput(deliveryRules.salesCommissionPercent.toString());
                }}
                className="py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                title="Reset this store's rate to system default"
              >
                Use Default ({deliveryRules.salesCommissionPercent}%)
              </button>
              <button
                type="button"
                onClick={() => {
                  const rateNum = Number(customCommissionRateInput);
                  if (isNaN(rateNum) || rateNum < 0) {
                    showToast('Please enter a valid commission percentage', 'error');
                    return;
                  }
                  void updateShopCommission(selectedShopForCommission.id, rateNum).then(() => setSelectedShopForCommission(null)).catch((error) => showToast(`Unable to save commission: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'));
                }}
                className="flex-1 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                Save Commission
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 13: EDIT STAFF FEATURE PERMISSIONS
         ======================================================== */}
      {staffToEditPermissions && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
          onClick={() => setStaffToEditPermissions(null)}
        >
          <div 
            className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-bold text-gray-900">Manage Staff Feature Access</h3>
              </div>
              <button
                onClick={() => setStaffToEditPermissions(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 bg-gray-50 rounded-2xl space-y-0.5">
              <div className="font-extrabold text-sm text-gray-900">{staffToEditPermissions.name}</div>
              <div className="text-[11px] text-gray-500">
                Role: <strong>{staffToEditPermissions.role}</strong> · Email: {staffToEditPermissions.email}
              </div>
            </div>

            <div className="space-y-2">
              <label className="block font-semibold text-gray-700 text-xs">
                Select Features and Modules Permitted
              </label>
              <div className="grid grid-cols-2 gap-2 p-3 bg-gray-50 rounded-xl border border-gray-200">
                {[
                  { id: 'overview', label: 'Overview & KPIs' },
                  { id: 'orders', label: 'Orders & Dispatch' },
                  { id: 'riders', label: 'Riders & Payouts' },
                  { id: 'shops', label: 'Shops & Moderation' },
                  { id: 'finance', label: 'Finance & Wallets' },
                  { id: 'ads', label: 'Ads & Banners' },
                  { id: 'staff', label: 'Staff Roster' },
                  { id: 'settings', label: 'Delivery Rules' }
                ].map((feat) => (
                  <label key={feat.id} className="flex items-center space-x-2 text-[11px] font-medium text-gray-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editPermissionsList.includes(feat.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setEditPermissionsList([...editPermissionsList, feat.id]);
                        } else {
                          setEditPermissionsList(editPermissionsList.filter((p) => p !== feat.id));
                        }
                      }}
                      className="rounded border-gray-300 text-[#056B4E] focus:ring-[#056B4E]"
                    />
                    <span>{feat.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setStaffToEditPermissions(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  void updateStaffPermissions(staffToEditPermissions.id, editPermissionsList).then(() => setStaffToEditPermissions(null)).catch((error) => showToast(`Unable to save staff permissions: ${error instanceof Error ? error.message : 'Unexpected error.'}`, 'error'));
                }}
                className="flex-1 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                Save Permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          SUPER ADMIN MOBILE BOTTOM NAVIGATION DOCK
          Fixed to bottom on phones/tablets (`lg:hidden`) for 1-hand thumb access!
         ======================================================== */}
      <nav aria-label="Super Admin Navigation" className="fixed bottom-3 left-1/2 z-40 w-[min(96vw,780px)] -translate-x-1/2 rounded-2xl border border-slate-200/90 bg-white/95 px-2 py-2 shadow-[0_12px_45px_rgba(15,23,42,0.18)] backdrop-blur-xl sm:bottom-5 sm:px-3">
        <div className="flex items-center justify-around gap-1">
          {/* Overview */}
          <button
            onClick={() => {
              setActiveTab('overview');
              setShowMoreMobileMenu(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
              activeTab === 'overview'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <LayoutDashboard className={`w-5 h-5 transition-transform ${activeTab === 'overview' ? 'scale-110 text-[#056B4E]' : ''}`} />
            <span className="text-[10px] mt-1 tracking-tight">Overview</span>
          </button>

          {/* Orders */}
          <button
            onClick={() => {
              setActiveTab('orders');
              setShowMoreMobileMenu(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer relative ${
              activeTab === 'orders'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <ShoppingBag className={`w-5 h-5 transition-transform ${activeTab === 'orders' ? 'scale-110 text-[#056B4E]' : ''}`} />
              {pendingOrders.length > 0 && (
                <span className="absolute -top-1.5 -right-2 bg-[#F06522] text-white text-[9px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                  {pendingOrders.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Orders</span>
          </button>

          {/* Riders */}
          <button
            onClick={() => {
              setActiveTab('riders');
              setShowMoreMobileMenu(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer relative ${
              activeTab === 'riders'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <div className="relative">
              <Bike className={`w-5 h-5 transition-transform ${activeTab === 'riders' ? 'scale-110 text-[#056B4E]' : ''}`} />
              {(pendingRiderApplications.length > 0 || pendingWithdrawals.length > 0) && (
                <span className="absolute -top-1.5 -right-2 bg-[#2DD4BF] text-[#0A2E23] text-[9px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
                  {pendingRiderApplications.length + pendingWithdrawals.length}
                </span>
              )}
            </div>
            <span className="text-[10px] mt-1 tracking-tight">Riders</span>
          </button>

          {/* Shops */}
          <button
            onClick={() => {
              setActiveTab('shops');
              setShowMoreMobileMenu(false);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
              activeTab === 'shops'
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Store className={`w-5 h-5 transition-transform ${activeTab === 'shops' ? 'scale-110 text-[#056B4E]' : ''}`} />
            <span className="text-[10px] mt-1 tracking-tight">Shops</span>
          </button>

          {/* More Menu (Ads, Staff, Settings) */}
          <button
            onClick={() => setShowMoreMobileMenu(!showMoreMobileMenu)}
            className={`flex flex-col items-center justify-center py-1 px-2 rounded-xl transition-all cursor-pointer ${
              activeTab === 'ads' || activeTab === 'staff' || activeTab === 'settings' || showMoreMobileMenu
                ? 'text-[#056B4E] font-bold'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Sliders className="w-5 h-5" />
            <span className="text-[10px] mt-1 tracking-tight">More</span>
          </button>
        </div>
      </nav>

      {/* Mobile "More" Drawer for Ads, Staff, Settings */}
      {showMoreMobileMenu && (
        <div 
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/45 px-2 backdrop-blur-sm animate-in fade-in duration-150"
          onClick={() => setShowMoreMobileMenu(false)}
        >
          <div 
            className="w-full max-w-2xl space-y-3 rounded-t-3xl bg-white p-5 shadow-2xl animate-in slide-in-from-bottom duration-200 sm:mb-4 sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <span className="font-extrabold text-gray-900 text-sm">Super Admin Modules</span>
              <button onClick={() => setShowMoreMobileMenu(false)} className="p-1 rounded-full hover:bg-gray-100 text-gray-400">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                onClick={() => {
                  setActiveTab('ads');
                  setShowMoreMobileMenu(false);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  activeTab === 'ads' ? 'bg-[#056B4E] text-white font-bold' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Megaphone className="w-5 h-5" />
                <span className="text-[11px]">Ads & Banners</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('staff');
                  setShowMoreMobileMenu(false);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  activeTab === 'staff' ? 'bg-[#056B4E] text-white font-bold' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Users className="w-5 h-5" />
                <span className="text-[11px]">Staff Roster</span>
              </button>

              <button
                onClick={() => {
                  setActiveTab('settings');
                  setShowMoreMobileMenu(false);
                }}
                className={`p-3 rounded-2xl flex flex-col items-center justify-center space-y-1.5 transition-all cursor-pointer ${
                  activeTab === 'settings' ? 'bg-[#056B4E] text-white font-bold' : 'bg-gray-50 text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Settings className="w-5 h-5" />
                <span className="text-[11px]">Delivery Rules</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
