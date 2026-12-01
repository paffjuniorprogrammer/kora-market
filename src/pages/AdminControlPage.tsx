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
  PanelLeft,
  ChevronDown,
  Percent,
  Mail,
  MessageSquare,
  Lock,
  Unlock,
  ExternalLink,
  Camera
} from 'lucide-react';
import type { Order, Rider, RiderApplication, StaffMember, Shop } from '../types';
import { OrderStatusTimeline } from '../components/OrderStatusTimeline';
import { getSignedProofUrl } from '../lib/supabase';

export const AdminControlPage: React.FC = () => {
  const { 
    shops, 
    deliveryRules, 
    updateDeliveryRules,
    orders,
    markOrderPaid,
    rejectPaymentProof,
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
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showNotificationsDropdown, setShowNotificationsDropdown] = useState(false);
  const [liveTime, setLiveTime] = useState<string>('');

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
  const [withdrawalProofUrl, setWithdrawalProofUrl] = useState<string>('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80');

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
  const withdrawalProofFileInputRef = useRef<HTMLInputElement>(null);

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
  const [supportPhone, setSupportPhone] = useState<string>(deliveryRules.supportPhone || '+250 788 999 000');
  const [supportWhatsapp, setSupportWhatsapp] = useState<string>(deliveryRules.supportWhatsapp || '+250 788 999 001');
  const [supportEmail, setSupportEmail] = useState<string>(deliveryRules.supportEmail || 'support@koramarket.rw');
  const [termsUrl, setTermsUrl] = useState<string>(deliveryRules.termsUrl || 'https://koramarket.rw/terms-and-conditions');
  const [privacyUrl, setPrivacyUrl] = useState<string>(deliveryRules.privacyUrl || 'https://koramarket.rw/privacy-policy');
  const [refundPolicyUrl, setRefundPolicyUrl] = useState<string>(deliveryRules.refundPolicyUrl || 'https://koramarket.rw/refund-policy');

  // Platform Metrics
  const completedOrders = orders.filter((o) => o.status === 'Delivered');
  const pendingOrders = orders.filter((o) => o.status === 'Received' || o.status === 'Accepted');
  const liveRiders = riders.filter((r) => r.status === 'Active' || r.status === 'On Delivery');
  const pendingRiderApplications = riderApplications.filter((application) => application.status === 'Pending');
  const pendingWithdrawals = riderWithdrawals.filter((w) => w.status === 'Pending');
  const totalPlatformGMV = orders.reduce((sum, o) => sum + (o.paymentStatus === 'Paid' ? o.totalPrice : 0), 0);
  const totalCommissionEarned = Math.round(totalPlatformGMV * (deliveryRules.salesCommissionPercent / 100));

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
  const handleSaveRules = (e: React.FormEvent) => {
    e.preventDefault();
    updateDeliveryRules({
      salesCommissionPercent: Number(commissionRate) || 5.0,
      deliveryBaseFee: Number(baseFee) || 1500,
      ratePerKm: Number(ratePerKm) || 350,
      ratePerKg: Number(ratePerKg) || 150,
      supportPhone,
      supportWhatsapp,
      supportEmail,
      termsUrl,
      privacyUrl,
      refundPolicyUrl
    });
    showToast('Platform settings, contact numbers and delivery tariffs saved!', 'success');
  };

  // Handle Create Staff Member
  const handleCreateStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStaffName || !newStaffEmail) {
      showToast('Please provide a staff name and email', 'error');
      return;
    }
    addStaffMember({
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
  };

  // Handle Create Ad Banner
  const handleCreateAd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAdTitle) {
      showToast('Please enter an ad campaign title', 'error');
      return;
    }
    addMarketplaceAd({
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
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-6 pb-24">
      
      {/* ========================================================
          EXECUTIVE SUPER ADMIN TOP HEADER BAR
          Professional SaaS header with Live Clock, Profile, Notifications & Quick Portals (Sticky)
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
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0A2E23] to-[#056B4E] text-white flex items-center justify-center font-black text-xs shadow-xs shrink-0">
                KM
              </div>
              <div>
                <div className="flex items-center space-x-2">
                  <h1 className="text-sm sm:text-base font-black text-gray-900 tracking-tight">
                    Kora Admin
                  </h1>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" title="System Online" />
                </div>
                <div className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">
                  Rwanda Operations
                </div>
              </div>
            </div>
          </div>

          {/* Center: Live Date & Time in Rwanda */}
          <div className="hidden lg:flex items-center space-x-2 px-3 py-1.5 bg-gray-50 border border-gray-200/80 rounded-full text-xs text-gray-700 font-semibold">
            <Clock className="w-3.5 h-3.5 text-[#00A896]" />
            <span>{liveTime || 'Tuesday, 24 Nov · 18:05'}</span>
            <span className="text-gray-300">·</span>
            <span className="text-[#056B4E] font-bold">Kigali (CAT)</span>
          </div>

          {/* Right: Quick Portals, Notifications & Admin Profile */}
          <div className="flex items-center space-x-2 self-end md:self-center">
            
            {/* Return to the marketplace without changing account permissions */}
            <button
              onClick={() => setCurrentPage('home')}
              className="hidden sm:flex items-center space-x-1.5 px-3 py-1.5 bg-gray-50 hover:bg-gray-100 text-gray-700 rounded-xl text-xs font-semibold transition-colors border border-gray-200 cursor-pointer"
              title="Switch to Customer Marketplace"
            >
              <ShoppingBag className="w-3.5 h-3.5 text-[#00A896]" />
              <span>Marketplace</span>
            </button>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotificationsDropdown(!showNotificationsDropdown)}
                className="p-2 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 text-gray-600 transition-colors relative cursor-pointer"
                title="System Operational Notifications"
              >
                <Bell className="w-4 h-4" />
                {(pendingOrders.length + shops.filter((s) => s.status === 'Pending').length + pendingWithdrawals.length) > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-[#F06522] text-white text-[9px] font-black rounded-full flex items-center justify-center ring-2 ring-white">
                    {pendingOrders.length + shops.filter((s) => s.status === 'Pending').length + pendingWithdrawals.length}
                  </span>
                )}
              </button>

              {/* Notifications Dropdown */}
              {showNotificationsDropdown && (
                <>
                  <div 
                    className="fixed inset-0 z-40 bg-black/25 sm:bg-transparent backdrop-blur-[1px] sm:backdrop-blur-none"
                    onClick={() => setShowNotificationsDropdown(false)}
                  />
                  <div 
                    className="fixed sm:absolute inset-x-2 sm:inset-x-auto sm:right-0 top-16 sm:top-full sm:mt-2 w-auto sm:w-80 bg-white rounded-2xl shadow-xl border border-gray-100 p-3.5 z-50 animate-in fade-in zoom-in-95 duration-100 text-xs"
                    onClick={() => setShowNotificationsDropdown(false)}
                  >
                  <div className="flex items-center justify-between pb-2 border-b border-gray-100">
                    <span className="font-extrabold text-gray-900">System Tasks</span>
                    <span className="text-[10px] text-gray-400">Live Queue</span>
                  </div>

                  <div className="py-2 space-y-2">
                    <button
                      onClick={() => setActiveTab('orders')}
                      className="w-full text-left p-2 rounded-xl hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center space-x-2">
                        <ShoppingBag className="w-3.5 h-3.5 text-blue-600" />
                        <span className="font-bold text-gray-800">Pending Orders</span>
                      </div>
                      <span className="font-black px-1.5 py-0.5 rounded-full text-[10px] bg-blue-100 text-blue-800">
                        {pendingOrders.length}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('shops');
                        setShopSubTab('pending');
                      }}
                      className="w-full text-left p-2 rounded-xl hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center space-x-2">
                        <Store className="w-3.5 h-3.5 text-amber-600" />
                        <span className="font-bold text-gray-800">Shop Requests</span>
                      </div>
                      <span className="font-black px-1.5 py-0.5 rounded-full text-[10px] bg-amber-100 text-amber-800">
                        {shops.filter((s) => s.status === 'Pending').length}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('riders');
                        setRiderSubTab('withdrawals');
                      }}
                      className="w-full text-left p-2 rounded-xl hover:bg-gray-50 flex items-center justify-between cursor-pointer"
                    >
                      <div className="flex items-center space-x-2">
                        <Bike className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="font-bold text-gray-800">Rider Payouts</span>
                      </div>
                      <span className="font-black px-1.5 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800">
                        {pendingWithdrawals.length}
                      </span>
                    </button>
                  </div>
                </div>
                </>
              )}
            </div>

            {/* Profile Pill & Logout */}
            <div className="flex items-center space-x-2 pl-2 border-l border-gray-200">
              <img
                src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=100&q=80'}
                alt={currentUser?.name || 'Super Admin'}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-[#056B4E]/30 shrink-0"
              />
              <div className="hidden md:block leading-tight text-left">
                <div className="text-xs font-bold text-gray-900 truncate max-w-[110px]">
                  {currentUser?.name || 'Jean-Luc Mugenzi'}
                </div>
                <div className="text-[10px] font-black text-[#056B4E] uppercase">
                  Super Admin
                </div>
              </div>
              <button
                onClick={logoutUser}
                className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title="Sign Out of Platform"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ========================================================
            LEFT DESKTOP SIDEBAR (Collapsible & Fixed/Sticky on Scroll)
           ======================================================== */}
        {isSidebarOpen && (
          <div className="hidden lg:block lg:col-span-3 space-y-3 transition-all duration-200 sticky top-20 sm:top-[5.5rem] self-start max-h-[calc(100vh-6.5rem)] overflow-y-auto no-scrollbar">
            <div className="bg-[#0A2E23] rounded-3xl p-5 text-white shadow-md space-y-5">
              <div className="flex items-center space-x-2.5 pb-2 border-b border-emerald-800/40">
                <div className="w-8 h-8 rounded-xl bg-[#F06522] text-white flex items-center justify-center font-bold text-sm">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-sm tracking-tight leading-tight">Master Controller</div>
                  <div className="text-[10px] text-emerald-200">Rwanda Operations</div>
                </div>
              </div>

            <nav className="space-y-1.5 text-xs font-semibold">
              <button
                onClick={() => setActiveTab('overview')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                  activeTab === 'overview'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>Overview & KPIs</span>
              </button>

              <button
                onClick={() => setActiveTab('orders')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                  activeTab === 'orders'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <ShoppingBag className="w-4 h-4" />
                  <span>All Orders & Dispatch</span>
                </div>
                {pendingOrders.length > 0 && (
                  <span className="bg-[#F06522] text-white text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    {pendingOrders.length}
                  </span>
                )}
              </button>

              <button
                onClick={() => setActiveTab('riders')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                  activeTab === 'riders'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <Bike className="w-4 h-4" />
                  <span>Riders & Payouts</span>
                </div>
                {(pendingRiderApplications.length > 0 || pendingWithdrawals.length > 0) && (
                  <span className="bg-[#2DD4BF] text-[#0A2E23] text-[10px] font-black px-1.5 py-0.5 rounded-full">
                    {pendingRiderApplications.length + pendingWithdrawals.length}
                  </span>
                )}
              </button>

              {/* Shops Nav with Expandable Sub-Navigation */}
              <div>
                <button
                  onClick={() => {
                    setActiveTab('shops');
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between ${
                    activeTab === 'shops'
                      ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center space-x-2.5">
                    <Store className="w-4 h-4" />
                    <span>Shops & Moderation</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    {shops.filter((s) => s.status === 'Pending').length > 0 && (
                      <span className="bg-[#F06522] text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
                        {shops.filter((s) => s.status === 'Pending').length}
                      </span>
                    )}
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${activeTab === 'shops' ? 'rotate-180' : ''}`} />
                  </div>
                </button>

                {/* Fixed Side Sub-menu for Shops */}
                {activeTab === 'shops' && (
                  <div className="mt-1.5 ml-3 pl-3 border-l-2 border-emerald-600/50 space-y-1 py-1 text-[11px] animate-in fade-in duration-150">
                    <button
                      onClick={() => {
                        setActiveTab('shops');
                        setShopSubTab('live');
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-between ${
                        shopSubTab === 'live'
                          ? 'bg-emerald-800 text-white font-black shadow-xs'
                          : 'text-emerald-200 hover:text-white hover:bg-emerald-900/40'
                      }`}
                    >
                      <span>Live Stores</span>
                      <span className="text-[10px] opacity-75 font-mono">
                        {shops.filter((s) => s.status === 'Active' || s.status === 'Suspended').length}
                      </span>
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('shops');
                        setShopSubTab('pending');
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-between ${
                        shopSubTab === 'pending'
                          ? 'bg-emerald-800 text-white font-black shadow-xs'
                          : 'text-emerald-200 hover:text-white hover:bg-emerald-900/40'
                      }`}
                    >
                      <span>Pending Requests</span>
                      {shops.filter((s) => s.status === 'Pending').length > 0 && (
                        <span className="bg-amber-400 text-gray-900 text-[10px] font-black px-1.5 py-0.2 rounded-full animate-pulse">
                          {shops.filter((s) => s.status === 'Pending').length}
                        </span>
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setActiveTab('shops');
                        setShopSubTab('settlements');
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-between ${
                        shopSubTab === 'settlements'
                          ? 'bg-emerald-800 text-white font-black shadow-xs'
                          : 'text-emerald-200 hover:text-white hover:bg-emerald-900/40'
                      }`}
                    >
                      <span>Audit & Settlements</span>
                      <span className="text-[10px] opacity-75 font-mono">
                        {settlementRecords.length}
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                onClick={() => setActiveTab('ads')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                  activeTab === 'ads'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Megaphone className="w-4 h-4" />
                <span>Ads & Banners</span>
              </button>

              <button
                onClick={() => setActiveTab('staff')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                  activeTab === 'staff'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Staff & Roles</span>
              </button>

              <button
                onClick={() => setActiveTab('settings')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                  activeTab === 'settings'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Settings className="w-4 h-4" />
                <span>System & Delivery Rules</span>
              </button>
            </nav>
          </div>

          {/* Quick Platform Health Card */}
          <div className="bg-white rounded-3xl p-4 border border-gray-100 shadow-xs text-xs space-y-2">
            <div className="flex items-center justify-between text-gray-500 font-bold uppercase text-[10px]">
              <span>System Health</span>
              <span className="text-emerald-600 font-extrabold">99.98% Up</span>
            </div>
            <div className="flex justify-between items-center text-gray-800">
              <span>Platform GMV:</span>
              <span className="font-extrabold text-[#056B4E]">{totalPlatformGMV.toLocaleString()} RWF</span>
            </div>
            <div className="flex justify-between items-center text-gray-800">
              <span>Est. Commission:</span>
              <span className="font-extrabold text-[#F06522]">{totalCommissionEarned.toLocaleString()} RWF</span>
            </div>
          </div>
        </div>
        )}

        {/* ========================================================
            RIGHT MAIN CONTENT AREA (Expands to full width when sidebar is collapsed)
           ======================================================== */}
        <div className={`${isSidebarOpen ? 'lg:col-span-9' : 'lg:col-span-12'} space-y-6 transition-all duration-200`}>
          
          {/* ====================================================
              TAB 1: OVERVIEW & KPIS
             ==================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Marketplace Overview & Health
                </h2>
              </div>

              {/* 4 Core Top Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Completed Orders</span>
                  <div className="text-2xl sm:text-3xl font-black text-[#056B4E]">{completedOrders.length}</div>
                  <div className="text-[10px] text-gray-400">Total fulfilled deliveries</div>
                </div>

                <div className="bg-[#FFF8F4] p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-[#F06522]/20 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-[#F06522] font-semibold">Pending Orders</span>
                  <div className="text-2xl sm:text-3xl font-black text-[#F06522]">{pendingOrders.length}</div>
                  <div className="text-[10px] text-[#F06522]/80">Awaiting merchant or rider</div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Live Fleet Riders</span>
                  <div className="text-2xl sm:text-3xl font-black text-[#00A896]">{liveRiders.length}</div>
                  <div className="text-[10px] text-gray-400">{riders.length} total registered</div>
                </div>

                <div className="bg-white p-4 sm:p-5 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs space-y-1">
                  <span className="text-[11px] sm:text-xs text-gray-500 font-medium">Pending Approvals</span>
                  <div className="text-2xl sm:text-3xl font-black text-[#7C3AED]">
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
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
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
                            <span className="text-[#00A896] font-semibold">{ord.shopName}</span>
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
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Central Order Control Room
                </h2>
              </div>

              {/* Filters & Search */}
              <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-xs space-y-3">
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
              <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                          <td className="py-3 px-4 font-semibold text-[#00A896]">
                            {ord.shopName}
                          </td>
                          <td className="py-3 px-4 font-black text-gray-900">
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
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Riders Fleet & Wallet Payouts
                </h2>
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
                    <span className="bg-[#F06522] text-white text-[10px] font-black px-1.5 py-0.2 rounded-full">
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
                    <span className="bg-[#2DD4BF] text-[#0A2E23] text-[10px] font-black px-1.5 py-0.2 rounded-full">
                      {pendingRiderApplications.length}
                    </span>
                  )}
                </button>
              </div>

              {/* Sub-tab 1: Active Riders */}
              {riderSubTab === 'active' && (
                <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                            <td className="py-3 px-4 font-black text-[#056B4E]">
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
                  <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                              <div className="font-black text-base text-[#056B4E]">{w.amount.toLocaleString()} RWF</div>
                              <div className="text-[10px] text-gray-400">Net payout</div>
                            </div>

                            {w.status === 'Pending' && (
                              <div className="flex items-center space-x-2">
                                <button
                                  onClick={() => {
                                    setSelectedWithdrawalToApprove(w.id);
                                    setWithdrawalTxRef(`MTN-RW-${Math.floor(100000 + Math.random() * 900000)}`);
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
                                className="px-3 py-1.5 bg-[#E6F7F5] text-[#00A896] hover:bg-[#d0f2ee] font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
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
                  <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    {shopSubTab === 'live' && 'Live Stores & Commissions'}
                    {shopSubTab === 'pending' && 'Pending Store Verification Requests'}
                    {shopSubTab === 'settlements' && 'Audit & Settlements Ledger'}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E6F7F5] text-[#00A896] border border-[#00A896]/20">
                    {shopSubTab === 'live' && `${shops.filter((s) => s.status === 'Active' || s.status === 'Suspended').length} Stores`}
                    {shopSubTab === 'pending' && `${shops.filter((s) => s.status === 'Pending').length} Applicants`}
                    {shopSubTab === 'settlements' && `${settlementRecords.length} Records`}
                  </span>
                </div>
              </div>

              {/* Financial & Status KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="bg-white p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Gross Lifetime Earnings</span>
                    <h3 className="text-xl sm:text-2xl font-black text-gray-900 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.totalEarnings || 0), 0).toLocaleString()} <span className="text-xs font-bold text-gray-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Processed across all shops</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold">
                    <Wallet className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-3xl border border-rose-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-rose-600 uppercase tracking-wider">Unremitted Delivery Fees</span>
                    <h3 className="text-xl sm:text-2xl font-black text-rose-700 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.unremittedDeliveryFees || 0), 0).toLocaleString()} <span className="text-xs font-bold text-rose-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Held by shops, due to riders</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center font-bold">
                    <Bike className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-3xl border border-amber-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-amber-600 uppercase tracking-wider">Unpaid Commissions</span>
                    <h3 className="text-xl sm:text-2xl font-black text-amber-700 mt-0.5">
                      {shops.reduce((acc, s) => acc + (s.unpaidCommission || 0), 0).toLocaleString()} <span className="text-xs font-bold text-amber-500">RWF</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Owed to platform agency</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold">
                    <Receipt className="w-5 h-5" />
                  </div>
                </div>

                <div className="bg-white p-4 rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs flex items-center justify-between">
                  <div>
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Pending Applications</span>
                    <h3 className="text-xl sm:text-2xl font-black text-[#056B4E] mt-0.5">
                      {shops.filter((s) => s.status === 'Pending').length} <span className="text-xs font-bold text-gray-500">Shops</span>
                    </h3>
                    <p className="text-[10px] text-gray-500 mt-0.5">Waiting for document review</p>
                  </div>
                  <div className="w-10 h-10 rounded-2xl bg-[#E6F7F5] text-[#00A896] flex items-center justify-center font-bold">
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
                <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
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
                            <tr key={shop.id} className="hover:bg-[#E6F7F5]/30 transition-colors">
                              {/* Shop ID & Name */}
                              <td className="py-3.5 px-4">
                                <div className="flex items-center space-x-3">
                                  <img
                                    src={shop.image}
                                    alt={shop.name}
                                    className="w-10 h-10 rounded-xl object-cover ring-1 ring-gray-200 shrink-0"
                                  />
                                  <div>
                                    <div className="flex items-center space-x-1.5">
                                      <span className="font-extrabold text-gray-900 text-sm">{shop.name}</span>
                                      {shop.isVerified && (
                                        <span title="Verified Store">
                                          <CheckCircle2 className="w-3.5 h-3.5 text-[#00A896]" />
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center space-x-2 text-[10px] text-gray-500 mt-0.5">
                                      <span className="font-black px-1.5 py-0.2 rounded-md bg-gray-100 text-gray-800 border border-gray-200">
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
                                    className="text-[11px] text-[#00A896] hover:underline font-semibold flex items-center space-x-1"
                                  >
                                    <Phone className="w-3 h-3" />
                                    <span>{shop.phone}</span>
                                  </a>
                                  {shop.momoCode && (
                                    <div className="text-[10px] text-gray-400">
                                      MoMo: <strong>{shop.momoCode}</strong>
                                    </div>
                                  )}
                                </div>
                              </td>

                              {/* Location with Details Button */}
                              <td className="py-3.5 px-4">
                                <div className="space-y-1">
                                  <div className="text-xs font-semibold text-gray-800 flex items-center space-x-1 truncate max-w-[160px]">
                                    <MapPin className="w-3.5 h-3.5 text-[#00A896] shrink-0" />
                                    <span className="truncate">{shop.location}</span>
                                  </div>
                                  <button
                                    onClick={() => setSelectedShopForLocation(shop)}
                                    className="text-[10px] font-bold text-[#00A896] hover:text-[#007A6D] hover:underline cursor-pointer flex items-center space-x-0.5"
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
                                  className="group inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-gray-50 hover:bg-[#E6F7F5] border border-gray-200 hover:border-[#00A896]/40 transition-all cursor-pointer"
                                  title="Click to configure custom commission rate for this shop"
                                >
                                  <span className="font-black text-xs text-[#056B4E]">
                                    {shop.commissionRate !== undefined ? `${shop.commissionRate}%` : `${deliveryRules.salesCommissionPercent}%`}
                                  </span>
                                  <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded-md ${
                                    shop.commissionRate !== undefined ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-200 text-gray-700'
                                  }`}>
                                    {shop.commissionRate !== undefined ? 'Custom' : 'Default'}
                                  </span>
                                  <Percent className="w-3 h-3 text-gray-400 group-hover:text-[#00A896]" />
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
                                <div className={`font-black text-sm ${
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
                                <div className={`font-black text-sm ${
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
                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black inline-flex items-center space-x-1 ${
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
                                    className="p-1.5 bg-gray-100 hover:bg-[#E6F7F5] hover:text-[#00A896] text-gray-700 rounded-lg text-xs transition-colors cursor-pointer"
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
                                    className="p-1.5 bg-gray-100 hover:bg-[#E6F7F5] hover:text-[#00A896] text-gray-700 rounded-lg text-xs transition-colors cursor-pointer"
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

                  <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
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
                                      <img
                                        src={pendingShop.image}
                                        alt={pendingShop.name}
                                        className="w-10 h-10 rounded-xl object-cover ring-1 ring-amber-200 shrink-0"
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
                                    <div className="text-[11px] text-[#00A896] font-semibold">{pendingShop.phone}</div>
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
                                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-blue-100 text-blue-800 flex items-center space-x-1">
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

                  <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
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
                                  <div className="text-[10px] font-black text-[#00A896]">{record.shopCode}</div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                                    record.type === 'delivery_fees'
                                      ? 'bg-rose-100 text-rose-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {record.type === 'delivery_fees' ? 'Delivery Fees (To Riders)' : 'Platform Commission'}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <span className="font-black text-sm text-[#056B4E]">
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
                                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 flex items-center justify-center space-x-1">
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
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Marketplace Promotional Ads & Banners
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#E6F7F5] text-[#00A896] border border-[#00A896]/20">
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
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                              <div className="font-black text-xs text-[#056B4E] font-mono">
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
                                  onClick={() => toggleMarketplaceAd(ad.id)}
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
                                  onClick={() => deleteMarketplaceAd(ad.id)}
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
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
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

              <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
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
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F7F5] text-[#00A896] border border-[#00A896]/20">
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
                                className="text-[10px] text-[#00A896] hover:underline font-bold ml-1 cursor-pointer"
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
                              <span>{staff.status === 'Active' ? 'Login Allowed' : 'Login Blocked'}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-400 text-[11px]">
                            {staff.createdAt}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end space-x-1.5">
                              <button
                                onClick={() => toggleStaffStatus(staff.id)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold cursor-pointer transition-all border ${
                                  staff.status === 'Active'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                    : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                }`}
                                title={staff.status === 'Active' ? 'Block this staff member from continuing to login' : 'Allow this staff member to login'}
                              >
                                {staff.status === 'Active' ? 'Stop Login' : 'Allow Login'}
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
            <div className="space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  System Settings & Rules
                </h2>
              </div>

              <form onSubmit={handleSaveRules} className="space-y-6">
                
                {/* Section 1: Customer & Shop Support Contacts */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                    <Phone className="w-4 h-4 text-[#00A896]" />
                    <h3 className="text-sm sm:text-base font-bold text-gray-900">
                      Customer & Shop Support Helplines
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Call Support Hotline
                      </label>
                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={supportPhone}
                          onChange={(e) => setSupportPhone(e.target.value)}
                          placeholder="+250 788 999 000"
                          className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        WhatsApp Official Support
                      </label>
                      <div className="relative">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          value={supportWhatsapp}
                          onChange={(e) => setSupportWhatsapp(e.target.value)}
                          placeholder="+250 788 999 001"
                          className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-medium"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Support Email Address
                      </label>
                      <div className="relative">
                        <Mail className="w-3.5 h-3.5 text-blue-500 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="email"
                          value={supportEmail}
                          onChange={(e) => setSupportEmail(e.target.value)}
                          placeholder="support@koramarket.rw"
                          className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-medium"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 2: Commission & Delivery Fee Tariffs */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                    <Bike className="w-4 h-4 text-[#F06522]" />
                    <h3 className="text-sm sm:text-base font-bold text-gray-900">
                      Default Commission & Distance Delivery Tariffs
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Default Platform Commission (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={commissionRate}
                        onChange={(e) => setCommissionRate(e.target.value)}
                        placeholder="e.g. 5.0"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">Applies to shops without custom commission</span>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Delivery Base Fee (RWF)
                      </label>
                      <input
                        type="number"
                        value={baseFee}
                        onChange={(e) => setBaseFee(e.target.value)}
                        placeholder="e.g. 1500"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">Base fee for first 1.5 km</span>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Delivery Fee per Km (RWF)
                      </label>
                      <input
                        type="number"
                        value={ratePerKm}
                        onChange={(e) => setRatePerKm(e.target.value)}
                        placeholder="e.g. 350"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">Calculated dynamically by GPS distance</span>
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Rate per Kg Extra (RWF)
                      </label>
                      <input
                        type="number"
                        value={ratePerKg}
                        onChange={(e) => setRatePerKg(e.target.value)}
                        placeholder="e.g. 150"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] font-bold"
                      />
                      <span className="text-[10px] text-gray-400 mt-1 block">Heavy basket surcharge</span>
                    </div>
                  </div>
                </div>

                {/* Section 3: Legal Terms, Privacy Policy & Documentation */}
                <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                  <div className="flex items-center space-x-2 pb-2 border-b border-gray-100">
                    <FileText className="w-4 h-4 text-purple-600" />
                    <h3 className="text-sm sm:text-base font-bold text-gray-900">
                      Legal Documentation, Policy & Terms URLs
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-gray-700">Terms & Conditions</label>
                        {termsUrl && (
                          <a href={termsUrl} target="_blank" rel="noreferrer" className="text-[10px] text-[#00A896] hover:underline flex items-center space-x-0.5">
                            <span>Open</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                      <input
                        type="url"
                        value={termsUrl}
                        onChange={(e) => setTermsUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-[11px]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-gray-700">Privacy Policy</label>
                        {privacyUrl && (
                          <a href={privacyUrl} target="_blank" rel="noreferrer" className="text-[10px] text-[#00A896] hover:underline flex items-center space-x-0.5">
                            <span>Open</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                      <input
                        type="url"
                        value={privacyUrl}
                        onChange={(e) => setPrivacyUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-[11px]"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="font-semibold text-gray-700">Return & Refund Policy</label>
                        {refundPolicyUrl && (
                          <a href={refundPolicyUrl} target="_blank" rel="noreferrer" className="text-[10px] text-[#00A896] hover:underline flex items-center space-x-0.5">
                            <span>Open</span>
                            <ExternalLink className="w-2.5 h-2.5" />
                          </a>
                        )}
                      </div>
                      <input
                        type="url"
                        value={refundPolicyUrl}
                        onChange={(e) => setRefundPolicyUrl(e.target.value)}
                        placeholder="https://..."
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-[11px]"
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center space-x-3">
                  <button
                    type="submit"
                    className="bg-[#056B4E] hover:bg-[#03523B] text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-98"
                  >
                    Save All Platform Rules & Settings
                  </button>
                </div>
              </form>

              {/* Platform Settlement MoMo Setup */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-3 text-xs">
                <h3 className="font-bold text-gray-900 text-sm">Platform Central MoMo Billing Account</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <span className="text-gray-400 text-[10px] uppercase font-bold">MoMo Pay Code</span>
                    <div className="font-black text-gray-900 text-sm">182045</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <span className="text-gray-400 text-[10px] uppercase font-bold">Registered Entity</span>
                    <div className="font-black text-gray-900 text-sm">Kora Marketplace Ltd</div>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-2xl">
                    <span className="text-gray-400 text-[10px] uppercase font-bold">Hotline Support</span>
                    <div className="font-black text-gray-900 text-sm">{supportPhone || '+250 788 999 000'}</div>
                  </div>
                </div>
              </div>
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
            className="bg-white rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <div className="flex items-center space-x-2">
                  <h3 className="text-base sm:text-lg font-black text-gray-900">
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
                <strong>Super Admin Policy:</strong> You can inspect status, audit MoMo proof, and assign/unassign riders. Core delivery fulfillment status is updated directly by the shop and dispatched rider.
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
                    className="w-full py-1.5 bg-white border border-gray-200 text-gray-700 hover:text-[#00A896] font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                  >
                    <MapPin className="w-3 h-3 text-[#00A896]" />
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
                  <div className="text-[11px] text-gray-600">Musanze Market</div>
                </div>
                <div className="space-y-1 pt-1">
                  <a
                    href="tel:+250788123456"
                    className="w-full py-1.5 bg-[#00A896] text-white font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px]"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call Shop</span>
                  </a>
                  <button
                    onClick={() => navigateToShop(selectedOrderDetails.shopId)}
                    className="w-full py-1.5 bg-white border border-gray-200 text-gray-700 hover:text-[#00A896] font-bold rounded-xl flex items-center justify-center space-x-1 text-[11px] cursor-pointer"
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
            <div className="p-3.5 bg-[#E6F7F5]/50 border border-[#00A896]/20 rounded-2xl space-y-2">
              <div className="flex items-center space-x-1.5">
                <Bike className="w-4 h-4 text-[#00A896]" />
                <span className="font-extrabold text-gray-900 text-xs">
                  {selectedOrderDetails.rider ? 'Reassign Order to Another Rider' : 'Manually Assign Order to Live Rider'}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row items-center gap-2">
                <select
                  value={selectedRiderToAssign}
                  onChange={(e) => setSelectedRiderToAssign(e.target.value)}
                  className="w-full sm:flex-1 px-3 py-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#00A896]"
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
                    assignRiderToOrder(selectedOrderDetails.id, selectedRiderToAssign);
                    const assigned = riders.find((r) => r.id === selectedRiderToAssign);
                    setSelectedOrderDetails((prev) => prev ? { ...prev, rider: assigned } : null);
                    setSelectedRiderToAssign('');
                  }}
                  className="w-full sm:w-auto px-4 py-2 bg-[#00A896] hover:bg-[#028090] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shrink-0"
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
                <div className="pt-2 flex justify-between font-black text-gray-900 text-xs">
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
                    {selectedOrderDetails.paymentStatus} via MTN MoMo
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
            className="w-full max-w-xl rounded-3xl bg-white p-6 shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-gray-100 pb-4">
              <div>
                <h2 className="text-lg font-black text-gray-900">{selectedRiderApplication.name}</h2>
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
                  <span className="text-xs font-bold text-[#00A896]">Open secure document</span>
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
            className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div>
                <h3 className="text-base font-black text-gray-900">{selectedRiderForDocs.name}</h3>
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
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

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block font-semibold text-gray-700">Payment Proof (Device Upload / Camera)</label>
                  <span className="text-[10px] text-[#056B4E] font-bold">Device Upload Supported</span>
                </div>

                <input
                  type="file"
                  ref={withdrawalProofFileInputRef}
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === 'string') {
                          setWithdrawalProofUrl(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => withdrawalProofFileInputRef.current?.click()}
                  className="w-full mb-2 py-2 px-3 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#056B4E] border border-[#056B4E]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>Choose Photo / Screenshot from Device</span>
                </button>

                <input
                  type="text"
                  value={withdrawalProofUrl}
                  onChange={(e) => setWithdrawalProofUrl(e.target.value)}
                  placeholder="Or paste screenshot link (https://...)"
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-xs"
                />
                {withdrawalProofUrl && (
                  <div className="mt-2 max-h-28 rounded-xl overflow-hidden bg-gray-50 border border-gray-200 flex items-center justify-center">
                    <img src={withdrawalProofUrl} alt="Payout proof preview" className="max-h-28 object-contain" />
                  </div>
                )}
              </div>
            </div>

            <button
              onClick={() => {
                approveRiderWithdrawal(selectedWithdrawalToApprove, withdrawalProofUrl, withdrawalTxRef);
                setSelectedWithdrawalToApprove(null);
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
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
                  placeholder="e.g. 20% OFF Fresh Musanze Potatoes"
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
                  className="w-full mb-2 py-2 px-3 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#056B4E] border border-[#056B4E]/30 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 cursor-pointer"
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
            className="bg-white rounded-3xl max-w-lg w-full p-4 shadow-2xl space-y-3"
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
            className="bg-white rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <div className="w-8 h-8 rounded-xl bg-[#E6F7F5] text-[#00A896] flex items-center justify-center font-bold">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-gray-900">{selectedShopForLocation.name}</h3>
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
                    {selectedShopForLocation.locationDetails?.sector || 'Muhoza / Remera'}
                  </div>
                </div>
                <div className="p-3 bg-gray-50 rounded-2xl">
                  <span className="text-[10px] font-extrabold text-gray-400 uppercase">Cell</span>
                  <div className="font-bold text-gray-900 mt-0.5">
                    {selectedShopForLocation.locationDetails?.cell || 'Kigombe'}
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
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
                  <h3 className="text-base font-black text-gray-900">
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
                <span className="font-mono font-bold text-[#00A896]">{selectedShopForSettle.shop.code || selectedShopForSettle.shop.id}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-500 font-semibold">Settlement Category:</span>
                <span className="font-bold text-gray-800">
                  {selectedShopForSettle.type === 'delivery_fees' ? 'Delivery Fees (Remittance to Riders)' : 'Platform Commission Owed'}
                </span>
              </div>
              <div className="border-t border-gray-200 pt-2 flex justify-between items-center">
                <span className="text-xs font-bold text-gray-700">Amount Being Settled:</span>
                <span className="text-lg font-black text-[#056B4E]">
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
                placeholder="e.g. Remitted via MTN MoMo bulk transfer Tx #982310"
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
                  settleShopBalance(
                    selectedShopForSettle.shop.id,
                    selectedShopForSettle.type,
                    selectedShopForSettle.amount,
                    settleNote
                  );
                  setSelectedShopForSettle(null);
                  setSettleNote('');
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
            className="bg-white rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 max-h-[92vh] overflow-y-auto animate-in zoom-in-95 duration-150 text-xs"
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
                    <h3 className="text-base font-black text-gray-900">{selectedShopForDocs.name}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-800">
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
                <span className="text-[10px] font-bold text-gray-400 uppercase">MoMo Merchant Code</span>
                <div className="font-mono font-extrabold text-gray-900 mt-0.5">Private payout details</div>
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
                      className="px-2.5 py-1 bg-gray-100 hover:bg-[#E6F7F5] hover:text-[#00A896] text-gray-700 font-bold rounded-lg text-[10px] transition-colors cursor-pointer shrink-0"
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-2 text-rose-600 pb-2 border-b border-gray-100">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-black text-gray-900">Reject Application: {rejectingShop.name}</h3>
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
            className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center space-x-2 text-rose-600 pb-2 border-b border-gray-100">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-base font-black text-gray-900">Delete Shop Permanently</h3>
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
            className="bg-white rounded-3xl max-w-sm w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <Percent className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-black text-gray-900">Custom Commission Rate</h3>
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
                  className="w-full px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-black text-[#056B4E] outline-none focus:border-[#056B4E]"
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
                  updateShopCommission(selectedShopForCommission.id, rateNum);
                  setSelectedShopForCommission(null);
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
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <ShieldCheck className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-black text-gray-900">Manage Staff Feature Access</h3>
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
                  updateStaffPermissions(staffToEditPermissions.id, editPermissionsList);
                  setStaffToEditPermissions(null);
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
      <nav aria-label="Super Admin Navigation" className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-2 py-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.08)] lg:hidden">
        <div className="flex items-center justify-around max-w-md mx-auto">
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
                <span className="absolute -top-1.5 -right-2 bg-[#F06522] text-white text-[9px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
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
                <span className="absolute -top-1.5 -right-2 bg-[#2DD4BF] text-[#0A2E23] text-[9px] font-black rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center">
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
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-end lg:hidden animate-in fade-in duration-150"
          onClick={() => setShowMoreMobileMenu(false)}
        >
          <div 
            className="w-full bg-white rounded-t-3xl p-5 shadow-2xl space-y-3 animate-in slide-in-from-bottom duration-200"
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
