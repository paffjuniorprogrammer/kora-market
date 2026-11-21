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
  Bike
} from 'lucide-react';
import type { OrderStatus } from '../types';

export const OrdersPage: React.FC = () => {
  const { 
    orders, 
    setUploadPaymentProofModalOrder, 
    setIsCartOpen,
    showToast,
    currentPage,
    currentUser,
    logoutUser,
    openLoginModal
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<'orders' | 'cart' | 'favourites' | 'profile'>(
    currentPage === 'profile' ? 'profile' : 'orders'
  );
  const [callingRider, setCallingRider] = useState(false);

  useEffect(() => {
    if (currentPage === 'profile') {
      setActiveTab('profile');
    }
  }, [currentPage]);

  // Take the primary active order (e.g. #1042 or the latest order)
  const activeOrder = orders.find((o) => o.status !== 'Delivered' && o.status !== 'Cancelled') || orders[0];
  const earlierOrders = orders.filter((o) => o.id !== activeOrder?.id);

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

  const currentStepIdx = activeOrder ? getStepIndex(activeOrder.status) : 3;

  const handleCallRider = (phone: string, riderName: string) => {
    setCallingRider(true);
    showToast(`Calling rider ${riderName} at ${phone}...`, 'info');
    setTimeout(() => {
      setCallingRider(false);
    }, 2500);
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 pb-24">
      {/* Mobile Horizontal Tabs */}
      <div className="lg:hidden flex items-center space-x-2 overflow-x-auto no-scrollbar pb-3 mb-2">
        <button
          onClick={() => setActiveTab('orders')}
          className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'orders'
              ? 'bg-[#00A896] text-white shadow-xs'
              : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>My Orders ({orders.length})</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('cart');
            setIsCartOpen(true);
          }}
          className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'cart'
              ? 'bg-[#00A896] text-white shadow-xs'
              : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>My Cart</span>
        </button>

        <button
          onClick={() => {
            setActiveTab('favourites');
            showToast('Fresh Market & Tech Corner saved in your favourites');
          }}
          className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'favourites'
              ? 'bg-[#00A896] text-white shadow-xs'
              : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <Heart className="w-3.5 h-3.5" />
          <span>Saved Shops</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center space-x-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-[#00A896] text-white shadow-xs'
              : 'bg-white border border-gray-200 text-gray-700'
          }`}
        >
          <UserIcon className="w-3.5 h-3.5" />
          <span>Account</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        
        {/* Left Side Navigation (Desktop) */}
        <div className="hidden lg:block lg:col-span-3 space-y-2">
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
              {orders.length > 0 && (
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
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'cart'
                  ? 'bg-[#00A896] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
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
              className={`w-full text-left px-4 py-3 rounded-xl text-xs sm:text-sm font-semibold transition-all cursor-pointer flex items-center justify-between ${
                activeTab === 'favourites'
                  ? 'bg-[#00A896] text-white shadow-xs'
                  : 'text-gray-700 hover:bg-gray-50'
              }`}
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
                <span>Profile & Settings</span>
              </div>
            </button>
          </div>
        </div>

        {/* Right Main Content */}
        <div className="lg:col-span-9 space-y-5 sm:space-y-6">
          
          {/* PROFILE TAB */}
          {activeTab === 'profile' && (
            <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-gray-100 shadow-xs space-y-6">
              <div className="flex items-center space-x-4 pb-4 border-b border-gray-100">
                <img
                  src={currentUser?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'}
                  alt={currentUser?.name}
                  className="w-16 h-16 rounded-full object-cover ring-4 ring-[#00A896]/20"
                />
                <div>
                  <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                    {currentUser?.name || 'Customer Account'}
                  </h2>
                  <p className="text-xs sm:text-sm text-gray-500">{currentUser?.email || 'customer@kora.rw'}</p>
                  <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#E6F7F5] text-[#00A896]">
                    Active Shopper Account
                  </span>
                </div>
              </div>

              {/* Saved Addresses */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-gray-800 flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-[#00A896]" />
                  <span>Saved Delivery Addresses</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-xl border-2 border-[#00A896]/40 bg-[#E6F7F5]/30 text-xs space-y-1">
                    <div className="font-bold text-gray-900 flex items-center justify-between">
                      <span>Home (Primary)</span>
                      <span className="text-[#00A896] text-[10px] font-extrabold">DEFAULT</span>
                    </div>
                    <p className="text-gray-600">KG 125 St, Kimironko, Kigali</p>
                    <p className="text-gray-400 text-[11px]">Phone: {currentUser?.phone || '+250 788 444 888'}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-gray-200 bg-white text-xs space-y-1">
                    <div className="font-bold text-gray-900">Musanze Office</div>
                    <p className="text-gray-600">Near Musanze Central Market Gate 2</p>
                    <p className="text-gray-400 text-[11px]">Phone: {currentUser?.phone || '+250 788 444 888'}</p>
                  </div>
                </div>
              </div>

              {/* Switch Portal Section */}
              <div className="space-y-3 pt-2">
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

          {/* ORDERS TAB */}
          {activeTab === 'orders' && (
            <>
              {/* Header text */}
              <div className="space-y-0.5 sm:space-y-1">
                <div className="flex items-center space-x-2">
                  <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
                  <h1 className="text-xl sm:text-2xl font-black text-[#0F172A] tracking-tight">
                    Order Tracking & History
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-gray-500">
                  Follow your live motorcycle delivery from shop dispatch to your doorstep.
                </p>
              </div>

              {/* Active Order Card */}
              {activeOrder && (
                <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-7 border border-gray-100 shadow-sm space-y-5 sm:space-y-6">
                  
                  {/* Order Header info */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-gray-100">
                    <div>
                      <h2 className="text-base sm:text-lg font-bold text-[#13221C]">
                        Order {activeOrder.orderNumber} · {activeOrder.shopName}
                      </h2>
                      <p className="text-xs text-gray-500 mt-0.5">
                        Placed {activeOrder.placedTime} · {activeOrder.items.length} items · {activeOrder.totalPrice.toLocaleString()} RWF
                      </p>
                    </div>

                    <div className="inline-flex items-center self-start sm:self-center px-3 py-1 rounded-full text-xs font-bold bg-[#E6F7F5] text-[#00A896] border border-[#00A896]/30">
                      <span>{activeOrder.status}</span>
                    </div>
                  </div>

                  {/* Status Timeline Bar */}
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

                    {/* Visual Progress Bar */}
                    <div className="relative h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div 
                        className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#00A896] to-[#028090] rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, ((currentStepIdx + 1) / orderSteps.length) * 100)}%` }}
                      ></div>
                    </div>
                  </div>

                  {/* Rider & Payment Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                    
                    {/* Rider Card */}
                    <div className="bg-gray-50 p-4 rounded-2xl border border-gray-100 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-10 h-10 rounded-full bg-[#00A896] text-white flex items-center justify-center font-bold text-sm">
                            <Bike className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="text-xs sm:text-sm font-bold text-gray-900">
                              {activeOrder.rider?.name || 'Kalisa Innocent'}
                            </div>
                            <div className="text-[11px] text-gray-500">
                              Motorcycle: <strong className="text-gray-800">{activeOrder.rider?.motorcyclePlate || 'RAD 512 E'}</strong>
                            </div>
                          </div>
                        </div>

                        <button
                          onClick={() => handleCallRider(activeOrder.rider?.phone || '+250 788 333 444', activeOrder.rider?.name || 'Kalisa')}
                          disabled={callingRider}
                          className="bg-[#00A896] hover:bg-[#008B7A] text-white p-2.5 rounded-full shadow-xs cursor-pointer active:scale-95 transition-all"
                          title="Call Rider"
                        >
                          <Phone className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="text-xs text-gray-600 bg-white p-2.5 rounded-xl border border-gray-100">
                        <span className="font-bold text-gray-800">Delivering to: </span>
                        <span>{activeOrder.deliveryAddress}</span>
                      </div>
                    </div>

                    {/* Payment Proof Card */}
                    <div className="bg-[#FFF8F4] p-4 rounded-2xl border border-[#F06522]/20 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-[#F06522] uppercase tracking-wider text-[10px]">Payment Summary</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            activeOrder.paymentStatus === 'Paid' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                          }`}>
                            {activeOrder.paymentStatus}
                          </span>
                        </div>

                        <div className="flex justify-between text-xs text-gray-600">
                          <span>Subtotal + Delivery</span>
                          <span className="font-extrabold text-gray-900">{activeOrder.totalPrice.toLocaleString()} RWF</span>
                        </div>

                        <div 
                          onClick={() => setUploadPaymentProofModalOrder(activeOrder)}
                          className="border border-dashed border-[#F06522]/40 hover:border-[#F06522] bg-white rounded-xl p-2.5 text-center cursor-pointer transition-colors"
                        >
                          {activeOrder.paymentProofUrl ? (
                            <div className="text-xs text-[#00A896] font-medium flex items-center justify-center space-x-1.5">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Proof: {activeOrder.paymentProofUrl}</span>
                            </div>
                          ) : (
                            <p className="text-xs text-gray-600 font-medium">
                              Upload MoMo Screenshot / Proof
                            </p>
                          )}
                        </div>
                      </div>

                      <button
                        onClick={() => setUploadPaymentProofModalOrder(activeOrder)}
                        className="w-full bg-[#F06522] hover:bg-[#D85312] text-white font-semibold py-2 px-3 rounded-xl text-xs transition-all shadow-xs flex items-center justify-center space-x-1 cursor-pointer active:scale-95"
                      >
                        <span>{activeOrder.paymentProofUrl ? 'Update Proof' : 'Upload Proof'}</span>
                      </button>
                    </div>

                  </div>

                </div>
              )}

              {/* Earlier orders list */}
              <div className="space-y-2.5 pt-2">
                <h3 className="text-sm font-bold text-gray-800">Earlier Orders</h3>
                
                <div className="space-y-2">
                  {earlierOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-100 flex items-center justify-between text-xs hover:border-[#00A896]/30 transition-all shadow-xs"
                    >
                      <div className="space-y-0.5">
                        <h4 className="font-bold text-gray-900">
                          {ord.orderNumber} · {ord.shopName}
                        </h4>
                        <p className="text-gray-500">
                          {ord.placedTime} · {ord.totalPrice.toLocaleString()} RWF
                        </p>
                      </div>

                      <div>
                        {ord.status === 'Delivered' ? (
                          <span className="bg-[#EAF8F2] text-[#00A896] font-semibold px-2.5 py-1 rounded-full text-xs">
                            Delivered
                          </span>
                        ) : ord.status === 'Cancelled' ? (
                          <span className="bg-[#FFF5EE] text-[#F06522] font-semibold px-2.5 py-1 rounded-full text-xs">
                            Cancelled
                          </span>
                        ) : (
                          <span className="bg-amber-100 text-amber-800 font-semibold px-2.5 py-1 rounded-full text-xs">
                            {ord.status}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

        </div>

      </div>
    </div>
  );
};
