import React, { useState, useEffect } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { 
  Phone, 
  CheckCircle2, 
  Clock, 
  ShoppingBag, 
  Heart, 
  User as UserIcon,
  MapPin,
  LogOut,
  Store,
  ShieldCheck,
  ArrowRight,
  Bike,
  Star,
  X,
  AlertTriangle,
  Copy,
  Check,
  Navigation,
  UploadCloud,
  PackageCheck,
  CreditCard,
  Smartphone,
  PhoneCall
} from 'lucide-react';
import type { OrderStatus, Order } from '../types';

export const OrdersPage: React.FC = () => {
  const { 
    orders, 
    shops,
    setUploadPaymentProofModalOrder, 
    setIsCartOpen,
    showToast,
    currentPage,
    currentUser,
    logoutUser,
    openLoginModal,
    cancelOrder,
    completeOrderByCustomer,
    rateRider,
    updateUserProfile
  } = useMarketplace();

  // Navigation tab: orders | cart | favourites | profile
  const [activeTab, setActiveTab] = useState<'orders' | 'cart' | 'favourites' | 'profile'>(
    currentPage === 'profile' ? 'profile' : 'orders'
  );

  // Orders sub-tab: active | history
  const [ordersSubTab, setOrdersSubTab] = useState<'active' | 'history'>('active');

  // Cancel order modal
  const [orderToCancel, setOrderToCancel] = useState<Order | null>(null);

  // Complete order & rating modal
  const [orderToComplete, setOrderToComplete] = useState<Order | null>(null);
  const [selectedRating, setSelectedRating] = useState<number>(5);
  const [complimentTag, setComplimentTag] = useState<string>('Fast Delivery');
  const [ratingComment, setRatingComment] = useState<string>('');

  // Call rider state
  const [callingRider, setCallingRider] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Profile & Settings form state
  const [profName, setProfName] = useState(currentUser?.name || 'Aline Mugisha');
  const [profPhone, setProfPhone] = useState(currentUser?.phone || '+250 788 444 888');
  const [profEmail, setProfEmail] = useState(currentUser?.email || 'aline@kora.rw');
  const [profMomoNumber, setProfMomoNumber] = useState(currentUser?.momoNumber || currentUser?.phone || '+250 788 444 888');
  const [profMomoName, setProfMomoName] = useState(currentUser?.momoName || 'ALINE MUGISHA');
  const [profAddress, setProfAddress] = useState(currentUser?.gpsAddress || 'KG 125 St, Kimironko, Kigali');
  const [isLocatingGps, setIsLocatingGps] = useState(false);
  const [gpsCoordinates, setGpsCoordinates] = useState<{ lat: number; lng: number } | null>(
    currentUser?.gpsCoords || null
  );

  useEffect(() => {
    if (currentPage === 'profile') {
      setActiveTab('profile');
    } else if (currentPage === 'orders') {
      setActiveTab('orders');
    }
  }, [currentPage]);

  // Sync profile when currentUser changes
  useEffect(() => {
    if (currentUser) {
      setProfName(currentUser.name || '');
      setProfPhone(currentUser.phone || '');
      setProfEmail(currentUser.email || '');
      setProfMomoNumber(currentUser.momoNumber || currentUser.phone || '');
      setProfMomoName(currentUser.momoName || '');
      setProfAddress(currentUser.gpsAddress || 'KG 125 St, Kimironko, Kigali');
      if (currentUser.gpsCoords) setGpsCoordinates(currentUser.gpsCoords);
    }
  }, [currentUser]);

  // Partition orders
  const activeOrders = orders.filter((o) => o.status !== 'Delivered' && o.status !== 'Cancelled');
  const historyOrders = orders.filter((o) => o.status === 'Delivered' || o.status === 'Cancelled');

  const orderSteps: OrderStatus[] = [
    'Received',
    'Accepted',
    'Preparing',
    'Rider assigned',
    'Picked up',
    'Delivered'
  ];

  const getStepIndex = (status: OrderStatus) => {
    return orderSteps.indexOf(status);
  };

  const handleCallRider = (phone: string, riderName: string) => {
    setCallingRider(true);
    showToast(`Calling rider ${riderName} at ${phone}...`, 'info');
    setTimeout(() => {
      setCallingRider(false);
    }, 2500);
  };

  const handleCopyCode = (code: string, dialString: string) => {
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    showToast(`MoMo code ${code} copied! Dial: ${dialString}`);
    setTimeout(() => setCopiedCode(null), 3000);
  };

  // GPS Location detection
  const handleDetectGps = () => {
    if (!navigator.geolocation) {
      showToast('Geolocation is not supported by your browser.', 'error');
      return;
    }

    setIsLocatingGps(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setGpsCoordinates({ lat: latitude, lng: longitude });
        // Format readable address
        const detectedAddress = `Near KG 125 St, Kimironko, Kigali (GPS: ${latitude.toFixed(4)}, ${longitude.toFixed(4)})`;
        setProfAddress(detectedAddress);
        setIsLocatingGps(false);
        showToast('GPS coordinates acquired successfully!');
      },
      (err) => {
        setIsLocatingGps(false);
        // Fallback demo Kigali location
        const fallback = 'KN 4 Ave, Nyarugenge, Kigali (-1.9536, 30.0605)';
        setProfAddress(fallback);
        setGpsCoordinates({ lat: -1.9536, lng: 30.0605 });
        showToast('Using approximate Kigali GPS coordinates: ' + err.message, 'info');
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  // Save profile and settings
  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      name: profName,
      phone: profPhone,
      email: profEmail,
      momoNumber: profMomoNumber,
      momoName: profMomoName,
      gpsAddress: profAddress,
      gpsCoords: gpsCoordinates || undefined
    });
  };

  // Confirm cancellation
  const handleConfirmCancel = () => {
    if (!orderToCancel) return;
    cancelOrder(orderToCancel.id);
    showToast(`Order #${orderToCancel.orderNumber} was cancelled.`, 'info');
    setOrderToCancel(null);
  };

  // Confirm delivery completion & release rider fee
  const handleConfirmCompletion = () => {
    if (!orderToComplete) return;
    const finalReview = complimentTag ? `${complimentTag}: ${ratingComment}`.trim() : ratingComment;
    if (orderToComplete.status === 'Delivered') {
      rateRider(orderToComplete.id, selectedRating, finalReview);
    } else {
      completeOrderByCustomer(orderToComplete.id, selectedRating, finalReview);
    }
    setOrderToComplete(null);
    setSelectedRating(5);
    setRatingComment('');
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        
        {/* Left Side Navigation (Desktop Sticky) */}
        <div className="hidden lg:block lg:col-span-3 space-y-2 sticky top-4 self-start">
          <div className="bg-white p-2.5 rounded-2xl border border-gray-100 shadow-xs space-y-1">
            <button
              onClick={() => setActiveTab('orders')}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'orders'
                  ? 'bg-[#00A896] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <Clock className="w-4 h-4" />
                <span>My Orders</span>
              </div>
              {activeOrders.length > 0 ? (
                <span className="bg-[#F06522] text-white text-[10px] font-black px-2 py-0.5 rounded-full animate-pulse">
                  {activeOrders.length} Active
                </span>
              ) : (
                <span className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${activeTab === 'orders' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-700'}`}>
                  {orders.length}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setActiveTab('cart');
                setIsCartOpen(true);
              }}
              className="w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between text-gray-700 hover:bg-gray-50"
            >
              <div className="flex items-center space-x-2.5">
                <ShoppingBag className="w-4 h-4" />
                <span>My Cart</span>
              </div>
            </button>

            <button
              onClick={() => {
                setActiveTab('favourites');
                showToast('Fresh Market & Tech Corner saved in your favourites');
              }}
              className="w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between text-gray-700 hover:bg-gray-50"
            >
              <div className="flex items-center space-x-2.5">
                <Heart className="w-4 h-4" />
                <span>Saved Shops</span>
              </div>
            </button>

            <button
              onClick={() => setActiveTab('profile')}
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'profile'
                  ? 'bg-[#00A896] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center space-x-2.5">
                <UserIcon className="w-4 h-4" />
                <span>Account & GPS Settings</span>
              </div>
            </button>
          </div>
        </div>

        {/* Right Main Content */}
        <div className="lg:col-span-9 space-y-5 sm:space-y-6">
          
          {/* ========================================================
              TAB 1: ORDERS (ACTIVE ORDERS + ORDER HISTORY)
             ======================================================== */}
          {activeTab === 'orders' && (
            <>
              {/* Header text with Sub-Tab switcher */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                  <h1 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight">
                    My Orders & Live Dispatch
                  </h1>
                </div>

                {/* Sub-tab pills: Active Orders vs Order History */}
                <div className="flex items-center bg-gray-100 p-1 rounded-2xl text-xs font-bold self-start sm:self-center">
                  <button
                    onClick={() => setOrdersSubTab('active')}
                    className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5 ${
                      ordersSubTab === 'active'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>Active Orders</span>
                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                      activeOrders.length > 0 ? 'bg-[#F06522] text-white' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {activeOrders.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setOrdersSubTab('history')}
                    className={`px-3.5 py-1.5 rounded-xl transition-all cursor-pointer flex items-center space-x-1.5 ${
                      ordersSubTab === 'history'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-500 hover:text-gray-900'
                    }`}
                  >
                    <span>Past History</span>
                    <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-gray-200 text-gray-600">
                      {historyOrders.length}
                    </span>
                  </button>
                </div>
              </div>

              {/* ACTIVE ORDERS SECTION */}
              {ordersSubTab === 'active' && (
                <div className="space-y-6">
                  {activeOrders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-8 sm:p-12 text-center border border-gray-100 space-y-3 shadow-xs">
                      <div className="w-14 h-14 rounded-full bg-[#E6F7F5] text-[#00A896] flex items-center justify-center mx-auto">
                        <ShoppingBag className="w-7 h-7" />
                      </div>
                      <h3 className="text-base font-bold text-gray-900">No Active Deliveries Right Now</h3>
                      <p className="text-xs text-gray-500 max-w-sm mx-auto">
                        All your previous orders have been completed. Browse our Rwandan verified shops to place a fresh order!
                      </p>
                      <button
                        onClick={() => setActiveTab('cart')}
                        className="mt-2 px-5 py-2.5 bg-[#00A896] hover:bg-[#008B7A] text-white font-bold rounded-2xl text-xs transition-all shadow-xs cursor-pointer inline-flex items-center space-x-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        <span>Explore Marketplace</span>
                      </button>
                    </div>
                  ) : (
                    activeOrders.map((order) => {
                      const shopInfo = shops.find((s) => s.id === order.shopId);
                      const momoMerchantCode = shopInfo?.momoCode || '054 221';
                      const momoMerchantName = shopInfo?.momoName || `${order.shopName.toUpperCase()} LTD`;
                      const ussdDialCode = `*182*8*1*${momoMerchantCode}*${order.totalPrice}#`;
                      const currentStepIdx = getStepIndex(order.status);
                      const isCancellable = order.status === 'Received' || order.status === 'Accepted' || order.status === 'Preparing';

                      return (
                        <div 
                          key={order.id}
                          className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-gray-100 shadow-sm space-y-5 sm:space-y-6"
                        >
                          {/* Order Header Info */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                            <div className="flex items-center space-x-3">
                              {shopInfo?.image && (
                                <img
                                  src={shopInfo.image}
                                  alt={order.shopName}
                                  className="w-11 h-11 rounded-2xl object-cover ring-2 ring-[#00A896]/20 shrink-0"
                                />
                              )}
                              <div>
                                <div className="flex items-center space-x-2">
                                  <h2 className="text-base sm:text-lg font-bold text-[#13221C]">
                                    Order #{order.orderNumber}
                                  </h2>
                                  <span className="text-gray-400">·</span>
                                  <span className="font-semibold text-gray-700 text-xs sm:text-sm">
                                    {order.shopName}
                                  </span>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                  Placed at {order.placedTime} · {order.items.length} items · Total: <strong className="text-gray-900">{order.totalPrice.toLocaleString()} RWF</strong>
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center space-x-2 self-start sm:self-center">
                              <span className={`px-3 py-1 rounded-full text-xs font-bold border ${
                                order.status === 'Delivered'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-[#E6F7F5] text-[#00A896] border-[#00A896]/30'
                              }`}>
                                {order.status}
                              </span>

                              {/* Cancel Button (allowed only before rider picks up order) */}
                              {isCancellable ? (
                                <button
                                  onClick={() => setOrderToCancel(order)}
                                  className="px-3 py-1 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-full text-xs font-bold transition-all cursor-pointer"
                                  title="Cancel order before rider picks it up"
                                >
                                  Cancel Order
                                </button>
                              ) : (
                                <span 
                                  className="text-[10px] text-gray-400 font-medium bg-gray-50 px-2.5 py-1 rounded-full border border-gray-200 cursor-not-allowed"
                                  title="Order already dispatched onto motorcycle, cannot cancel"
                                >
                                  Picked up by Rider
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Live Status Progress Bar */}
                          <div className="space-y-2">
                            <div className="grid grid-cols-6 gap-1 text-center text-[9px] sm:text-xs font-semibold text-gray-600">
                              {orderSteps.map((step, idx) => {
                                const isPassed = idx <= currentStepIdx;
                                const isCurrent = idx === currentStepIdx;
                                return (
                                  <div 
                                    key={step} 
                                    className={`transition-colors truncate ${
                                      isCurrent ? 'text-[#00A896] font-bold' : isPassed ? 'text-gray-800' : 'text-gray-400'
                                    }`}
                                  >
                                    {step}
                                  </div>
                                );
                              })}
                            </div>

                            <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                              <div 
                                className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#00A896] to-[#028090] rounded-full transition-all duration-500"
                                style={{ width: `${Math.min(100, ((currentStepIdx + 1) / orderSteps.length) * 100)}%` }}
                              />
                            </div>
                          </div>

                          {/* 2-Column Grid: MoMo Payment Code & Rider Details */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            
                            {/* Card 1: Shop Payment Details & Device Proof Upload */}
                            <div className="bg-[#FFF8F4] p-4 sm:p-5 rounded-2xl border border-[#F06522]/25 space-y-3 flex flex-col justify-between">
                              <div className="space-y-2.5">
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center space-x-1.5 text-[#F06522] font-bold text-xs uppercase tracking-wider">
                                    <Smartphone className="w-4 h-4" />
                                    <span>Pay Shop Merchant MoMo</span>
                                  </div>
                                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                    order.paymentStatus === 'Paid'
                                      ? 'bg-emerald-100 text-emerald-800'
                                      : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {order.paymentStatus}
                                  </span>
                                </div>

                                {/* MoMo Code Box */}
                                <div className="bg-white p-3 rounded-xl border border-[#F06522]/30 space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[11px] text-gray-500 font-medium">Merchant Pay Code:</span>
                                    <button
                                      onClick={() => handleCopyCode(momoMerchantCode, ussdDialCode)}
                                      className="flex items-center space-x-1 text-[11px] font-bold text-[#F06522] hover:underline cursor-pointer"
                                    >
                                      {copiedCode === momoMerchantCode ? (
                                        <>
                                          <Check className="w-3 h-3 text-emerald-600" />
                                          <span className="text-emerald-600">Copied!</span>
                                        </>
                                      ) : (
                                        <>
                                          <Copy className="w-3 h-3" />
                                          <span>Copy Code</span>
                                        </>
                                      )}
                                    </button>
                                  </div>
                                  <div className="text-base font-black font-mono text-gray-900 tracking-wide">
                                    {momoMerchantCode}
                                  </div>
                                  <div className="text-[11px] text-gray-600 font-semibold truncate">
                                    {momoMerchantName}
                                  </div>
                                </div>

                                {/* USSD Quick Dial Instruction */}
                                <div className="bg-white/80 p-2.5 rounded-xl border border-gray-200 text-xs text-gray-700 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                  <div>
                                    <div className="text-[10px] text-gray-500 font-bold uppercase">MTN / Airtel USSD Dial:</div>
                                    <code className="text-xs font-mono font-bold text-[#056B4E]">{ussdDialCode}</code>
                                  </div>
                                  <div className="flex items-center space-x-1.5 self-end sm:self-center shrink-0">
                                    <a
                                      href={`tel:${encodeURIComponent(ussdDialCode)}`}
                                      onClick={() => showToast(`Opening phone dialer: ${ussdDialCode}`)}
                                      className="flex items-center space-x-1 px-3 py-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white rounded-xl text-[11px] font-bold shadow-xs cursor-pointer transition-all active:scale-95"
                                      title="Open phone dialer and dial USSD automatically"
                                    >
                                      <PhoneCall className="w-3.5 h-3.5" />
                                      <span>Pay on Phone</span>
                                    </a>

                                    <button
                                      type="button"
                                      onClick={() => handleCopyCode(ussdDialCode, ussdDialCode)}
                                      className="flex items-center space-x-1 px-2.5 py-1.5 hover:bg-gray-100 rounded-xl text-gray-700 border border-gray-200 text-[11px] font-semibold cursor-pointer transition-colors"
                                      title="Copy USSD code"
                                    >
                                      <Copy className="w-3.5 h-3.5" />
                                      <span className="hidden sm:inline">Copy</span>
                                    </button>
                                  </div>
                                </div>

                                {/* Amount Breakdown */}
                                <div className="flex items-center justify-between text-xs text-gray-600 pt-1">
                                  <span>Items Subtotal: <strong>{order.itemsSubtotal.toLocaleString()} RWF</strong></span>
                                  <span>Delivery Fee: <strong>{order.deliveryFee.toLocaleString()} RWF</strong></span>
                                </div>
                              </div>

                              {/* Upload Proof of Payment Zone (Device Upload) */}
                              <div className="space-y-2 pt-2 border-t border-[#F06522]/20">
                                {order.paymentProofUrl ? (
                                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex items-center justify-between text-xs">
                                    <div className="flex items-center space-x-2 text-emerald-800">
                                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                                      <span className="font-semibold truncate max-w-[170px]">
                                        Proof attached ({order.paymentProofUrl.startsWith('data:') ? 'Device Image' : order.paymentProofUrl})
                                      </span>
                                    </div>
                                    <button
                                      onClick={() => setUploadPaymentProofModalOrder(order)}
                                      className="text-[11px] font-bold text-[#00A896] hover:underline cursor-pointer"
                                    >
                                      Update
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => setUploadPaymentProofModalOrder(order)}
                                    className="w-full py-2.5 px-3 bg-[#F06522] hover:bg-[#D85312] text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-2 cursor-pointer"
                                  >
                                    <UploadCloud className="w-4 h-4" />
                                    <span>Upload Payment Proof (Device / Camera)</span>
                                  </button>
                                )}
                              </div>
                            </div>

                            {/* Card 2: Assigned Rider Details & Complete Order Action */}
                            <div className="bg-gray-50 p-4 sm:p-5 rounded-2xl border border-gray-100 space-y-4 flex flex-col justify-between">
                              <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                  <div className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center space-x-1.5">
                                    <Bike className="w-4 h-4 text-[#00A896]" />
                                    <span>Assigned Delivery Rider</span>
                                  </div>
                                  {order.rider ? (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                      {order.status === 'Picked up' ? 'On The Way' : 'Assigned'}
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                      Dispatching Rider...
                                    </span>
                                  )}
                                </div>

                                {order.rider ? (
                                  <div className="bg-white p-3 rounded-xl border border-gray-200/80 flex items-center justify-between">
                                    <div className="flex items-center space-x-3">
                                      <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-[#056B4E] to-[#00A896] text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0">
                                        {order.rider.letter || order.rider.name.charAt(0)}
                                      </div>
                                      <div>
                                        <div className="text-xs sm:text-sm font-bold text-gray-900">
                                          {order.rider.name}
                                        </div>
                                        <div className="text-[11px] text-gray-500 flex items-center space-x-2 mt-0.5">
                                          <span>Plate: <strong className="text-gray-800">{order.rider.motorcyclePlate}</strong></span>
                                          <span>·</span>
                                          <span className="flex items-center text-amber-500 font-bold">
                                            <Star className="w-3 h-3 fill-amber-400 mr-0.5" />
                                            {order.rider.rating || 4.9}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    <button
                                      onClick={() => handleCallRider(order.rider?.phone || '+250 788 000 000', order.rider?.name || 'Rider')}
                                      disabled={callingRider}
                                      className="p-2.5 rounded-full bg-[#00A896] hover:bg-[#008B7A] text-white shadow-xs cursor-pointer transition-transform active:scale-95"
                                      title="Call Rider"
                                    >
                                      <Phone className="w-4 h-4" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="bg-white p-3.5 rounded-xl border border-gray-200 text-xs text-gray-500 text-center space-y-1">
                                    <Clock className="w-5 h-5 text-amber-500 mx-auto" />
                                    <p className="font-semibold text-gray-700">Waiting for Rider Assignment</p>
                                    <p className="text-[11px]">The shop is packing your items. A verified Kigali rider will be assigned shortly.</p>
                                  </div>
                                )}

                                {/* Delivery Address Box */}
                                <div className="text-xs text-gray-600 bg-white p-2.5 rounded-xl border border-gray-200/80 space-y-0.5">
                                  <div className="font-bold text-gray-800 flex items-center space-x-1">
                                    <MapPin className="w-3.5 h-3.5 text-[#00A896]" />
                                    <span>Delivering to:</span>
                                  </div>
                                  <p className="pl-4 text-gray-600">{order.deliveryAddress}</p>
                                </div>
                              </div>

                              {/* MARK ORDER COMPLETED BUTTON */}
                              <div className="pt-2 border-t border-gray-200">
                                <button
                                  onClick={() => setOrderToComplete(order)}
                                  className="w-full py-3 px-4 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer active:scale-95"
                                >
                                  <PackageCheck className="w-4 h-4" />
                                  <span>I Have Received My Order (Release Rider Coin)</span>
                                </button>
                                <p className="text-[10px] text-center text-gray-400 mt-1">
                                  Releases {order.deliveryFee.toLocaleString()} RWF to the rider wallet and completes order.
                                </p>
                              </div>
                            </div>

                          </div>

                          {/* Ordered Items Summary */}
                          <div className="bg-gray-50 p-3 sm:p-4 rounded-2xl border border-gray-100 text-xs space-y-2">
                            <span className="font-bold text-gray-700 block text-[11px] uppercase tracking-wide">
                              Items in this package ({order.items.length}):
                            </span>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                              {order.items.map((it, idx) => (
                                <div key={it.product?.id || idx} className="flex items-center justify-between bg-white p-2 rounded-xl border border-gray-200/60">
                                  <div className="flex items-center space-x-2">
                                    <span className="font-bold text-[#00A896]">{it.quantity}x</span>
                                    <span className="font-medium text-gray-900 truncate max-w-[140px] sm:max-w-[180px]">{it.product?.name || 'Item'}</span>
                                    <span className="text-[10px] text-gray-400">({it.product?.unit || 'unit'})</span>
                                  </div>
                                  <span className="font-semibold text-gray-700">{(it.price * it.quantity).toLocaleString()} RWF</span>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>
                      );
                    })
                  )}
                </div>
              )}

              {/* ORDER HISTORY SECTION */}
              {ordersSubTab === 'history' && (
                <div className="space-y-3">
                  {historyOrders.length === 0 ? (
                    <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 text-xs text-gray-500">
                      No completed or cancelled orders in your past history yet.
                    </div>
                  ) : (
                    historyOrders.map((ord) => (
                      <div
                        key={ord.id}
                        className="bg-white p-4 sm:p-5 rounded-2xl border border-gray-100 shadow-xs hover:border-[#00A896]/30 transition-all space-y-3 text-xs"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-gray-100">
                          <div>
                            <div className="flex items-center space-x-2">
                              <h4 className="font-bold text-gray-900 text-sm">
                                Order #{ord.orderNumber}
                              </h4>
                              <span className="text-gray-400">·</span>
                              <span className="text-gray-700 font-medium">{ord.shopName}</span>
                            </div>
                            <p className="text-gray-500 text-[11px] mt-0.5">
                              Completed {ord.placedTime} · {ord.items.length} items · Total: <strong>{ord.totalPrice.toLocaleString()} RWF</strong>
                            </p>
                          </div>

                          <div className="flex items-center space-x-2">
                            {ord.status === 'Delivered' ? (
                              <span className="bg-[#EAF8F2] text-[#00A896] font-bold px-3 py-1 rounded-full text-xs">
                                ✓ Delivered
                              </span>
                            ) : (
                              <span className="bg-rose-50 text-rose-600 font-bold px-3 py-1 rounded-full text-xs">
                                Cancelled
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Rider & rating details in history */}
                        {ord.rider && (
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-gray-600 bg-gray-50 p-2.5 rounded-xl gap-2">
                            <div className="flex items-center space-x-2">
                              <Bike className="w-3.5 h-3.5 text-[#00A896]" />
                              <span>Delivered by <strong>{ord.rider.name}</strong> ({ord.rider.motorcyclePlate})</span>
                            </div>

                            {ord.riderRating ? (
                              <div className="flex items-center space-x-1 text-amber-500 font-bold">
                                <span>Rated:</span>
                                <div className="flex items-center">
                                  {[1, 2, 3, 4, 5].map((star) => (
                                    <Star 
                                      key={star} 
                                      className={`w-3 h-3 ${star <= (ord.riderRating || 5) ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} 
                                    />
                                  ))}
                                </div>
                                {ord.riderReview && <span className="text-gray-500 font-normal italic">({ord.riderReview})</span>}
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setOrderToComplete(ord);
                                }}
                                className="text-[#00A896] font-bold hover:underline cursor-pointer flex items-center space-x-1"
                              >
                                <Star className="w-3 h-3 text-amber-400" />
                                <span>Rate Rider</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </>
          )}

          {/* ========================================================
              TAB 2: PROFILE & GPS LOCATION & MOMO PAYMENT SETTINGS
             ======================================================== */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-gray-100 shadow-xs space-y-6">
              
              {/* Profile Card Header */}
              <div className="flex items-center space-x-4 pb-4 border-b border-gray-100">
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                  alt={currentUser?.name}
                  className="w-16 h-16 rounded-full object-cover ring-4 ring-[#00A896]/20 shadow-xs shrink-0"
                />
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                    {currentUser?.name || 'Customer Account'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">{currentUser?.email || 'customer@kora.rw'}</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E6F7F5] text-[#00A896]">
                    Rwanda Verified Client
                  </span>
                </div>
              </div>

              {/* Form: Profile, GPS Location & MoMo Payment Configuration */}
              <form onSubmit={handleSaveProfile} className="space-y-5 text-xs">
                
                {/* Section 1: Customer Contact Info */}
                <div className="space-y-3">
                  <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                    <UserIcon className="w-4 h-4 text-[#00A896]" />
                    <span>Personal & Contact Info</span>
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Full Name</label>
                      <input
                        type="text"
                        value={profName}
                        onChange={(e) => setProfName(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={profPhone}
                        onChange={(e) => setProfPhone(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Email Address</label>
                      <input
                        type="email"
                        value={profEmail}
                        onChange={(e) => setProfEmail(e.target.value)}
                        required
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: GPS Location Settings */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                      <Navigation className="w-4 h-4 text-[#00A896]" />
                      <span>GPS Delivery Location</span>
                    </h3>
                    <span className="text-[11px] text-emerald-600 font-semibold">
                      Exact Motorcycle Navigation
                    </span>
                  </div>

                  <div className="p-4 bg-[#E6F7F5]/40 border border-[#00A896]/30 rounded-2xl space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <p className="text-gray-700 leading-snug">
                        Enable instant GPS localization so riders can pinpoint your building or gate without confusion.
                      </p>
                      <button
                        type="button"
                        onClick={handleDetectGps}
                        disabled={isLocatingGps}
                        className="px-4 py-2 bg-[#00A896] hover:bg-[#008B7A] text-white font-bold rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                      >
                        <Navigation className={`w-3.5 h-3.5 ${isLocatingGps ? 'animate-spin' : ''}`} />
                        <span>{isLocatingGps ? 'Locating via GPS...' : 'Detect GPS Location'}</span>
                      </button>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">Delivery Street Address / LandMark</label>
                      <input
                        type="text"
                        value={profAddress}
                        onChange={(e) => setProfAddress(e.target.value)}
                        placeholder="e.g. KG 125 St, House 42, Kimironko, Kigali"
                        className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]"
                      />
                    </div>

                    {gpsCoordinates && (
                      <div className="text-[11px] text-[#056B4E] font-medium flex items-center space-x-1.5 bg-white p-2 rounded-xl border border-[#00A896]/20">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>GPS Coordinates locked: {gpsCoordinates.lat.toFixed(5)}, {gpsCoordinates.lng.toFixed(5)}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Section 3: Customer MoMo Payment Account Settings */}
                <div className="space-y-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center space-x-2">
                      <CreditCard className="w-4 h-4 text-[#F06522]" />
                      <span>Mobile Money Account Settings</span>
                    </h3>
                    <span className="text-[11px] text-[#F06522] font-semibold">
                      MTN MoMo / Airtel Money
                    </span>
                  </div>

                  <div className="p-4 bg-[#FFF8F4] border border-[#F06522]/30 rounded-2xl space-y-3">
                    <p className="text-gray-600 leading-snug">
                      Your registered phone number and account name used for express checkout, merchant verification, and automated refund returns.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-gray-700 font-semibold mb-1">
                          MoMo Payment Number (MTN / Airtel)
                        </label>
                        <input
                          type="tel"
                          value={profMomoNumber}
                          onChange={(e) => setProfMomoNumber(e.target.value)}
                          placeholder="+250 788 123 456"
                          required
                          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#F06522]"
                        />
                      </div>
                      <div>
                        <label className="block text-gray-700 font-semibold mb-1">
                          Registered MoMo Account Name
                        </label>
                        <input
                          type="text"
                          value={profMomoName}
                          onChange={(e) => setProfMomoName(e.target.value)}
                          placeholder="e.g. ALINE MUGISHA"
                          required
                          className="w-full px-3.5 py-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#F06522]"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Submit Save Profile Settings */}
                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full sm:w-auto px-6 py-2.5 bg-[#00A896] hover:bg-[#008B7A] text-white font-bold rounded-xl text-xs transition-all shadow-md cursor-pointer"
                  >
                    Save Profile, GPS & Payment Settings
                  </button>
                </div>
              </form>

              {/* Switch Portal Section */}
              <div className="space-y-3 pt-3 border-t border-gray-100">
                <h3 className="text-sm font-bold text-gray-800">Switch Account Portal</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div 
                    onClick={() => openLoginModal('seller')}
                    className="p-3.5 rounded-xl border border-blue-100 bg-blue-50/50 hover:bg-blue-50 transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Store className="w-5 h-5 text-blue-600" />
                      <div>
                        <div className="text-xs font-bold text-blue-900">Shop Owner Portal</div>
                        <div className="text-[11px] text-blue-600">Manage Fresh Market products & orders</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-blue-500" />
                  </div>

                  <div 
                    onClick={() => openLoginModal('admin')}
                    className="p-3.5 rounded-xl border border-purple-100 bg-purple-50/50 hover:bg-purple-50 transition-colors cursor-pointer flex items-center justify-between"
                  >
                    <div className="flex items-center space-x-2.5">
                      <ShieldCheck className="w-5 h-5 text-purple-600" />
                      <div>
                        <div className="text-xs font-bold text-purple-900">Super Admin Portal</div>
                        <div className="text-[11px] text-purple-600">Platform pricing, riders, commissions</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-purple-500" />
                  </div>
                </div>
              </div>

              {/* Sign out */}
              <div className="pt-2">
                <button
                  onClick={logoutUser}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 border border-rose-200 transition-colors flex items-center space-x-2 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out of Account</span>
                </button>
              </div>

            </div>
          )}

        </div>

      </div>

      {/* ========================================================
          MODAL 1: CONFIRM ORDER CANCELLATION
         ======================================================== */}
      {orderToCancel && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setOrderToCancel(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-sm w-full p-5 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1">
              <h3 className="text-base font-bold text-gray-900">Cancel Order #{orderToCancel.orderNumber}?</h3>
              <p className="text-gray-500">
                You can cancel this order now because the motorcycle rider has not picked it up yet.
              </p>
            </div>

            <div className="bg-gray-50 p-3 rounded-2xl text-[11px] space-y-1 text-gray-600">
              <div className="flex justify-between">
                <span>Shop:</span>
                <span className="font-bold text-gray-900">{orderToCancel.shopName}</span>
              </div>
              <div className="flex justify-between">
                <span>Total amount:</span>
                <span className="font-bold text-gray-900">{orderToCancel.totalPrice.toLocaleString()} RWF</span>
              </div>
            </div>

            <div className="flex items-center space-x-2 pt-1">
              <button
                onClick={() => setOrderToCancel(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Keep Order
              </button>
              <button
                onClick={handleConfirmCancel}
                className="flex-1 py-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer"
              >
                Yes, Cancel Order
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL 2: COMPLETE ORDER & RELEASE RIDER COIN + RATE RIDER
         ======================================================== */}
      {orderToComplete && (
        <div 
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setOrderToComplete(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-100 space-y-4 animate-in zoom-in-95 duration-150 text-xs"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-gray-100">
              <div className="flex items-center space-x-2">
                <PackageCheck className="w-5 h-5 text-[#056B4E]" />
                <h3 className="text-base font-black text-gray-900">Confirm Order Arrival</h3>
              </div>
              <button
                onClick={() => setOrderToComplete(null)}
                className="p-1 rounded-full hover:bg-gray-100 text-gray-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-gray-600 leading-snug">
              Confirm that you have received your package from <strong>{orderToComplete.shopName}</strong>. 
              Completing this will immediately release <strong>{orderToComplete.deliveryFee.toLocaleString()} RWF</strong> into the rider's wallet.
            </p>

            {/* Rider Identity Box */}
            {orderToComplete.rider && (
              <div className="p-3 bg-emerald-50/60 border border-emerald-200/60 rounded-2xl flex items-center space-x-3">
                <div className="w-10 h-10 rounded-full bg-[#056B4E] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {orderToComplete.rider.letter || orderToComplete.rider.name.charAt(0)}
                </div>
                <div>
                  <div className="font-bold text-gray-900">{orderToComplete.rider.name}</div>
                  <div className="text-[11px] text-gray-500">
                    Motorcycle: {orderToComplete.rider.motorcyclePlate} · Release payout: +{orderToComplete.deliveryFee.toLocaleString()} RWF
                  </div>
                </div>
              </div>
            )}

            {/* Star Rating Selection */}
            <div className="space-y-2 py-1">
              <label className="block font-bold text-gray-800 text-center">
                Rate your Rider Delivery Experience
              </label>
              
              <div className="flex items-center justify-center space-x-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setSelectedRating(star)}
                    className="p-1 hover:scale-125 transition-transform cursor-pointer"
                  >
                    <Star 
                      className={`w-7 h-7 ${star <= selectedRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`} 
                    />
                  </button>
                ))}
              </div>
              <p className="text-center text-[11px] font-bold text-amber-600">
                {selectedRating === 5 && '⭐⭐⭐⭐⭐ Exceptional Service!'}
                {selectedRating === 4 && '⭐⭐⭐⭐ Great Delivery!'}
                {selectedRating === 3 && '⭐⭐⭐ Good Service'}
                {selectedRating === 2 && '⭐⭐ Below Expectations'}
                {selectedRating === 1 && '⭐ Poor Service'}
              </p>
            </div>

            {/* Compliment Quick Badges */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-gray-600">Quick Compliment Tag:</span>
              <div className="flex flex-wrap gap-1.5">
                {[
                  '⚡ Fast Delivery',
                  '🤝 Polite & Friendly',
                  '📦 Careful Handling',
                  '🎯 On-Time Arrival',
                  '🛡️ Safe Driving'
                ].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setComplimentTag(tag)}
                    className={`px-2.5 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                      complimentTag === tag
                        ? 'bg-[#056B4E] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>

            {/* Optional Comment */}
            <div>
              <input
                type="text"
                placeholder="Optional feedback for the rider (e.g. Great driver!)..."
                value={ratingComment}
                onChange={(e) => setRatingComment(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#056B4E]"
              />
            </div>

            {/* Action Buttons */}
            <div className="flex items-center space-x-2 pt-2">
              <button
                onClick={() => setOrderToComplete(null)}
                className="flex-1 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Back
              </button>
              <button
                onClick={handleConfirmCompletion}
                className="flex-1 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-colors shadow-xs cursor-pointer flex items-center justify-center space-x-1"
              >
                <Check className="w-4 h-4" />
                <span>Complete & Release Coins</span>
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
