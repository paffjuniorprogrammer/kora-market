import React, { useState } from 'react';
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
  ArrowLeft, 
  ArrowUpRight, 
  Sliders, 
  UserPlus, 
  CreditCard
} from 'lucide-react';
import type { Order, Rider, StaffMember } from '../types';

export const AdminControlPage: React.FC = () => {
  const { 
    shops, 
    updateShopStatus, 
    deliveryRules, 
    updateDeliveryRules,
    orders,
    riders,
    riderWithdrawals,
    staffMembers,
    marketplaceAds,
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
    switchPortal,
    navigateToShop,
    showToast
  } = useMarketplace();

  // Active Navigation Tab
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'riders' | 'shops' | 'ads' | 'staff' | 'settings'>('overview');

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
  const [selectedWithdrawalToApprove, setSelectedWithdrawalToApprove] = useState<string | null>(null);
  const [withdrawalTxRef, setWithdrawalTxRef] = useState<string>('');
  const [withdrawalProofUrl, setWithdrawalProofUrl] = useState<string>('https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?auto=format&fit=crop&w=800&q=80');

  // Staff Modal State
  const [showCreateStaffModal, setShowCreateStaffModal] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPhone, setNewStaffPhone] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<StaffMember['role']>('Dispatcher');

  // Ads Modal State
  const [showCreateAdModal, setShowCreateAdModal] = useState(false);
  const [newAdTitle, setNewAdTitle] = useState('');
  const [newAdSubtitle, setNewAdSubtitle] = useState('');
  const [newAdBadge, setNewAdBadge] = useState('Special Promo');
  const [newAdImageUrl, setNewAdImageUrl] = useState('');
  const [newAdTargetType, setNewAdTargetType] = useState<'shop' | 'category' | 'external'>('category');
  const [newAdTargetValue, setNewAdTargetValue] = useState('Groceries');

  // Delivery & Commission Rules Form State
  const [commissionRate, setCommissionRate] = useState<string>(deliveryRules.salesCommissionPercent.toString());
  const [baseFee, setBaseFee] = useState<string>(deliveryRules.deliveryBaseFee.toString());
  const [ratePerKm, setRatePerKm] = useState<string>(deliveryRules.ratePerKm.toString());
  const [ratePerKg, setRatePerKg] = useState<string>(deliveryRules.ratePerKg.toString());

  // Platform Metrics
  const completedOrders = orders.filter((o) => o.status === 'Delivered');
  const pendingOrders = orders.filter((o) => o.status === 'Received' || o.status === 'Accepted');
  const liveRiders = riders.filter((r) => r.status === 'Active' || r.status === 'On Delivery');
  const pendingRiderApplications = riders.filter((r) => r.applicationStatus === 'Pending');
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
      ratePerKg: Number(ratePerKg) || 150
    });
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
      status: 'Active'
    });
    setNewStaffName('');
    setNewStaffEmail('');
    setNewStaffPhone('');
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
          TOP SUPER ADMIN CONTROL BAR
          Matching client & seller sleek modern top header
         ======================================================== */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-3 sm:p-5 border border-gray-100 shadow-xs mb-3 sm:mb-6 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl bg-gradient-to-br from-[#0A2E23] to-[#056B4E] text-white flex items-center justify-center font-black text-lg shadow-sm shrink-0">
            <ShieldCheck className="w-6 h-6 text-[#2DD4BF]" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h1 className="text-sm sm:text-xl font-black text-gray-900 tracking-tight">
                Super Admin Control Brain
              </h1>
              <span className="px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-extrabold bg-emerald-100 text-emerald-800 flex items-center space-x-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                <span>Kora Live (Rwanda)</span>
              </span>
            </div>
            <p className="text-[11px] sm:text-xs text-gray-500">
              Master oversight: {orders.length} Total Orders · {liveRiders.length} Live Riders · {shops.length} Registered Shops
            </p>
          </div>
        </div>

        {/* Action Controls: Switch to Client or Shop portal */}
        <div className="flex items-center space-x-2 self-end md:self-center">
          <button
            onClick={() => switchPortal('client')}
            className="flex items-center space-x-1.5 px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-2xl text-xs font-bold transition-all cursor-pointer border border-gray-200"
            title="Switch to Customer Marketplace"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Client Marketplace</span>
            <span className="sm:hidden">Client</span>
          </button>

          <button
            onClick={() => switchPortal('seller')}
            className="flex items-center space-x-1.5 px-3 py-2 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] rounded-2xl text-xs font-bold transition-all cursor-pointer border border-[#00A896]/20"
            title="Switch to Shop Merchant Dashboard"
          >
            <Store className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Shop Dashboard</span>
            <span className="sm:hidden">Shop</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ========================================================
            LEFT DESKTOP SIDEBAR (Visible on Desktop lg:block)
           ======================================================== */}
        <div className="hidden lg:block lg:col-span-3 space-y-3">
          <div className="bg-[#0A2E23] rounded-3xl p-5 text-white shadow-md space-y-5">
            <div className="flex items-center space-x-2.5 pb-2 border-b border-emerald-800/40">
              <div className="w-8 h-8 rounded-xl bg-[#F06522] text-white flex items-center justify-center font-bold text-sm">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight leading-tight">Master Controller</div>
                <div className="text-[10px] text-emerald-200">System Brain & Auditor</div>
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

              <button
                onClick={() => setActiveTab('shops')}
                className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all cursor-pointer flex items-center space-x-2.5 ${
                  activeTab === 'shops'
                    ? 'bg-[#056B4E] text-white font-bold shadow-xs'
                    : 'text-emerald-100 hover:bg-white/10'
                }`}
              >
                <Store className="w-4 h-4" />
                <span>Shops & Moderation</span>
              </button>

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

        {/* ========================================================
            RIGHT MAIN CONTENT AREA
           ======================================================== */}
        <div className="lg:col-span-9 space-y-6">
          
          {/* ====================================================
              TAB 1: OVERVIEW & KPIS
             ==================================================== */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Marketplace Overview & Health
                </h2>
                <p className="text-xs sm:text-sm text-gray-500">
                  Real-time pulse of orders, active delivery riders, and shop volumes across Rwanda.
                </p>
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
                  <div>
                    <h3 className="text-base font-bold text-gray-900">Live Orders Across Marketplace</h3>
                    <p className="text-xs text-gray-500">Super admin master view of active shop transactions</p>
                  </div>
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
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Central Order Control Room
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Oversight of every order, client, merchant, rider assignment, and MoMo proof across Rwanda.
                  </p>
                </div>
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
                    <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase text-[10px] font-extrabold">
                      <tr>
                        <th className="py-3 px-4">Order</th>
                        <th className="py-3 px-4">Customer & Phone</th>
                        <th className="py-3 px-4">Shop</th>
                        <th className="py-3 px-4">Amount</th>
                        <th className="py-3 px-4">Assigned Rider</th>
                        <th className="py-3 px-4">Payment</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4 text-right">Actions</th>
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
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Riders Fleet & Wallet Payouts
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Manage active riders, audit submitted credentials (NIDA, licenses), and approve MoMo wallet withdrawals.
                  </p>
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
                      <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase text-[10px] font-extrabold">
                        <tr>
                          <th className="py-3 px-4">Rider</th>
                          <th className="py-3 px-4">Plate</th>
                          <th className="py-3 px-4">Phone</th>
                          <th className="py-3 px-4">Completed Trips</th>
                          <th className="py-3 px-4">Wallet Balance</th>
                          <th className="py-3 px-4">Total Earned</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Credentials</th>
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
                                {applicant.letter}
                              </div>
                              <div>
                                <div className="font-extrabold text-gray-900 text-sm">{applicant.name}</div>
                                <div className="text-gray-500 text-[11px]">
                                  Phone: <strong>{applicant.phone}</strong> · Motorcycle Plate: <strong>{applicant.motorcyclePlate}</strong>
                                </div>
                                <div className="text-[10px] text-gray-400 mt-0.5">
                                  {applicant.joinedDate} · Submitted {applicant.documents?.length || 0} credential documents
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 self-start sm:self-center">
                              <button
                                onClick={() => setSelectedRiderForDocs(applicant)}
                                className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
                              >
                                <FileText className="w-3.5 h-3.5" />
                                <span>Inspect Documents</span>
                              </button>

                              <button
                                onClick={() => approveRiderApplication(applicant.id)}
                                className="px-3.5 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all cursor-pointer shadow-xs"
                              >
                                Accept & Onboard
                              </button>

                              <button
                                onClick={() => rejectRiderApplication(applicant.id)}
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
              TAB 4: SHOPS MODERATION
             ==================================================== */}
          {activeTab === 'shops' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  Registered Marketplace Shops
                </h2>
                <p className="text-xs sm:text-sm text-gray-500">
                  Review shop statuses, locations, MoMo codes, and manage store access.
                </p>
              </div>

              <div className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden">
                <div className="divide-y divide-gray-100">
                  {shops.map((shop) => (
                    <div 
                      key={shop.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs hover:bg-gray-50/60 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <img 
                          src={shop.image} 
                          alt={shop.name} 
                          className="w-11 h-11 rounded-2xl object-cover ring-1 ring-gray-200 shrink-0" 
                        />
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className="font-extrabold text-gray-900 text-sm">{shop.name}</h4>
                            <span className={`px-2 py-0.5 rounded-full text-[9px] font-black ${
                              shop.status === 'Active'
                                ? 'bg-emerald-100 text-emerald-800'
                                : shop.status === 'Pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}>
                              {shop.status}
                            </span>
                          </div>
                          <p className="text-gray-500 text-[11px]">
                            {shop.location} · MoMo Code: <strong>{shop.momoCode || '390123'}</strong> ({shop.momoName || shop.name})
                          </p>
                          <p className="text-gray-400 text-[10px]">
                            Hours: {shop.openTime || '07:00'} - {shop.closeTime || '21:00'} · Category: {shop.category}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 self-start sm:self-center">
                        <button
                          onClick={() => navigateToShop(shop.id)}
                          className="px-3 py-1.5 bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] font-bold rounded-xl text-xs transition-all cursor-pointer flex items-center space-x-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Shop</span>
                        </button>

                        {shop.status === 'Active' && (
                          <button
                            onClick={() => updateShopStatus(shop.id, 'Suspended')}
                            className="px-3 py-1.5 bg-gray-100 hover:bg-rose-50 hover:text-rose-600 text-gray-700 font-semibold rounded-xl text-xs cursor-pointer"
                          >
                            Suspend
                          </button>
                        )}

                        {shop.status === 'Pending' && (
                          <button
                            onClick={() => updateShopStatus(shop.id, 'Active')}
                            className="px-3 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs cursor-pointer shadow-xs"
                          >
                            Approve
                          </button>
                        )}

                        {shop.status === 'Suspended' && (
                          <button
                            onClick={() => updateShopStatus(shop.id, 'Active')}
                            className="px-3 py-1.5 bg-[#F06522] hover:bg-[#D85312] text-white font-bold rounded-xl text-xs cursor-pointer"
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ====================================================
              TAB 5: ADS & PROMOTIONS
             ==================================================== */}
          {activeTab === 'ads' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Marketplace Promotional Ads & Banners
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Control featured homepage promotion banners, discount campaigns, and sponsor placements.
                  </p>
                </div>
                <button
                  onClick={() => setShowCreateAdModal(true)}
                  className="px-4 py-2 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition-all cursor-pointer shadow-xs self-start sm:self-center"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create New Ad</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {marketplaceAds.map((ad) => (
                  <div 
                    key={ad.id}
                    className="bg-white rounded-3xl border border-gray-100 shadow-xs overflow-hidden flex flex-col justify-between"
                  >
                    <div className="relative h-36 bg-gray-100">
                      <img 
                        src={ad.imageUrl} 
                        alt={ad.title} 
                        className="w-full h-full object-cover" 
                      />
                      <span className="absolute top-3 left-3 bg-[#0A2E23]/90 text-white text-[10px] font-black px-2.5 py-0.5 rounded-full backdrop-blur-xs">
                        {ad.badge}
                      </span>
                      <span className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[10px] font-black ${
                        ad.active ? 'bg-emerald-500 text-white' : 'bg-gray-500 text-white'
                      }`}>
                        {ad.active ? 'Active' : 'Disabled'}
                      </span>
                    </div>

                    <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                      <div>
                        <h4 className="font-extrabold text-gray-900 text-sm leading-snug">{ad.title}</h4>
                        <p className="text-gray-500 text-xs mt-1 leading-snug">{ad.subtitle}</p>
                      </div>

                      <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                        <span className="text-gray-400 text-[11px]">
                          Target: <strong>{ad.targetValue}</strong> ({ad.clicks} clicks)
                        </span>
                        <button
                          onClick={() => toggleMarketplaceAd(ad.id)}
                          className={`px-3 py-1 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            ad.active 
                              ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                          }`}
                        >
                          {ad.active ? 'Deactivate' : 'Enable'}
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ====================================================
              TAB 6: STAFF MEMBERS
             ==================================================== */}
          {activeTab === 'staff' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                    Platform Staff & Permission Controls
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">
                    Grant operational access to dispatchers, support agents, and finance controllers.
                  </p>
                </div>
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
                    <thead className="bg-gray-50/80 border-b border-gray-100 text-gray-500 uppercase text-[10px] font-extrabold">
                      <tr>
                        <th className="py-3 px-4">Staff Name</th>
                        <th className="py-3 px-4">Role</th>
                        <th className="py-3 px-4">Contact</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Created Date</th>
                        <th className="py-3 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {staffMembers.map((staff) => (
                        <tr key={staff.id} className="hover:bg-gray-50/70 transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-extrabold text-gray-900">{staff.name}</div>
                            <div className="text-[11px] text-gray-400">{staff.email}</div>
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#E6F7F5] text-[#00A896] border border-[#00A896]/20">
                              {staff.role}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-600">
                            {staff.phone}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              staff.status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-600'
                            }`}>
                              {staff.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-gray-400">
                            {staff.createdAt}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              onClick={() => toggleStaffStatus(staff.id)}
                              className={`px-3 py-1 rounded-xl text-[11px] font-bold cursor-pointer transition-all ${
                                staff.status === 'Active'
                                  ? 'bg-rose-50 text-rose-600 hover:bg-rose-100'
                                  : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              }`}
                            >
                              {staff.status === 'Active' ? 'Deactivate' : 'Activate'}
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
              TAB 7: SETTINGS & DELIVERY RULES
             ==================================================== */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight">
                  System Settings & Rules
                </h2>
                <p className="text-xs sm:text-sm text-gray-500">
                  Global marketplace commission rates, rider delivery tariffs, and emergency controls.
                </p>
              </div>

              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-4">
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-gray-900">
                    Commission & Delivery Calculation Rules
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    These parameters calculate the dynamic checkout delivery fee and shop commission fees.
                  </p>
                </div>

                <form onSubmit={handleSaveRules} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Sales Commission (%)
                      </label>
                      <input
                        type="number"
                        step="0.1"
                        value={commissionRate}
                        onChange={(e) => setCommissionRate(e.target.value)}
                        placeholder="e.g. 5.0"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                      />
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
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Rate per Km (RWF)
                      </label>
                      <input
                        type="number"
                        value={ratePerKm}
                        onChange={(e) => setRatePerKm(e.target.value)}
                        placeholder="e.g. 350"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-gray-700 mb-1">
                        Rate per Kg (RWF)
                      </label>
                      <input
                        type="number"
                        value={ratePerKg}
                        onChange={(e) => setRatePerKg(e.target.value)}
                        placeholder="e.g. 150"
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                      />
                    </div>
                  </div>

                  <div>
                    <button
                      type="submit"
                      className="bg-[#F06522] hover:bg-[#D85312] text-white font-bold px-6 py-2.5 rounded-xl text-xs transition-all shadow-xs cursor-pointer active:scale-98"
                    >
                      Save Rules & Rates
                    </button>
                  </div>
                </form>
              </div>

              {/* Platform Settlement MoMo Setup */}
              <div className="bg-white rounded-3xl p-5 sm:p-6 border border-gray-100 shadow-xs space-y-3 text-xs">
                <h3 className="font-bold text-gray-900 text-sm">Platform Central MoMo Billing Account</h3>
                <p className="text-gray-500">
                  Account used to collect customer payments and settle delivery payouts with registered riders.
                </p>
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
                    <div className="font-black text-gray-900 text-sm">+250 788 999 000</div>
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
            <div className="p-3 bg-gray-50 rounded-2xl flex items-center justify-between">
              <div>
                <span className="text-gray-400 text-[10px] font-extrabold uppercase block">Payment Status</span>
                <span className="font-bold text-gray-900 text-xs">
                  {selectedOrderDetails.paymentStatus} via MTN MoMo
                </span>
              </div>
              {selectedOrderDetails.paymentProofUrl ? (
                <button
                  onClick={() => setProofPreviewUrl(selectedOrderDetails.paymentProofUrl!)}
                  className="px-3 py-1.5 bg-[#056B4E] text-white font-bold rounded-xl text-xs flex items-center space-x-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Inspect Proof</span>
                </button>
              ) : (
                <span className="text-gray-400 text-[11px]">No proof uploaded yet</span>
              )}
            </div>
          </div>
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
                <label className="block font-semibold text-gray-700 mb-1">Payment Proof Image URL</label>
                <input
                  type="text"
                  value={withdrawalProofUrl}
                  onChange={(e) => setWithdrawalProofUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E] text-xs"
                />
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
                <label className="block font-semibold text-gray-700 mb-1">Banner Image URL</label>
                <input
                  type="text"
                  placeholder="https://images.unsplash.com/..."
                  value={newAdImageUrl}
                  onChange={(e) => setNewAdImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
                />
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
