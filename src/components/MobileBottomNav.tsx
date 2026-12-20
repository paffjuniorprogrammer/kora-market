import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Home, Store, Clock, ShoppingBag, User as UserIcon } from 'lucide-react';

export const MobileBottomNav: React.FC = () => {
  const { 
    currentPage, 
    setCurrentPage, 
    cartTotalCount, 
    setIsCartOpen,
    currentUser,
    orders,
    openLoginModal
  } = useMarketplace();

  const activeOrdersCount = currentUser
    ? orders.filter((order) => order.status !== 'Delivered' && order.status !== 'Cancelled').length
    : 0;

  const handleAccountClick = () => {
    if (!currentUser) {
      openLoginModal();
    } else {
      setCurrentPage('profile');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 px-2 py-1.5 shadow-[0_-4px_20px_rgba(15,23,42,0.06)] backdrop-blur-md md:hidden">
      <div className="mx-auto flex max-w-md items-center justify-around">
        
        {/* Explore / Home */}
        <button
          onClick={() => setCurrentPage('home')}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 transition-colors ${
            currentPage === 'home' 
              ? 'font-bold text-[#056B4E]' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Home className={`h-5 w-5 ${currentPage === 'home' ? 'text-[#056B4E]' : ''}`} />
          <span className="mt-1 text-[11px] tracking-tight">Explore</span>
        </button>

        {/* Shops */}
        <button
          onClick={() => setCurrentPage('shops')}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 transition-colors ${
            currentPage === 'shops' || currentPage === 'shop-detail'
              ? 'font-bold text-[#056B4E]' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <Store className={`h-5 w-5 ${currentPage === 'shops' || currentPage === 'shop-detail' ? 'text-[#056B4E]' : ''}`} />
          <span className="mt-1 text-[11px] tracking-tight">Shops</span>
        </button>

        {/* Orders / Live Tracking */}
        <button
          onClick={() => setCurrentPage('orders')}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 transition-colors ${
            currentPage === 'orders' 
              ? 'font-bold text-[#056B4E]' 
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          <div className="relative">
            <Clock className={`h-5 w-5 ${currentPage === 'orders' ? 'text-[#056B4E]' : ''}`} />
            {activeOrdersCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F06522] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {activeOrdersCount}
              </span>
            )}
          </div>
          <span className="mt-1 text-[11px] tracking-tight">Orders</span>
        </button>

        {/* Cart Drawer Trigger */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="relative flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 text-slate-500 transition-colors hover:text-slate-800"
        >
          <div className="relative">
            <ShoppingBag className="h-5 w-5" />
            {cartTotalCount > 0 && (
              <span className="absolute -right-2 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#F06522] px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {cartTotalCount}
              </span>
            )}
          </div>
          <span className="mt-1 text-[11px] tracking-tight">Cart</span>
        </button>

        {/* Account / Profile / Login */}
        <button
          onClick={handleAccountClick}
          className={`flex cursor-pointer flex-col items-center justify-center rounded-xl px-3 py-1 transition-colors ${
            currentPage === 'profile'
              ? 'font-bold text-[#056B4E]'
              : 'text-slate-400 hover:text-slate-600'
          }`}
        >
          {currentUser?.avatar ? (
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className={`h-5 w-5 rounded-full object-cover ${
                currentPage === 'profile' ? 'ring-2 ring-[#056B4E]' : 'ring-1 ring-slate-300'
              }`}
            />
          ) : (
            <UserIcon className={`h-5 w-5 ${currentPage === 'profile' ? 'text-[#056B4E]' : ''}`} />
          )}
          <span className="mt-1 max-w-[54px] truncate text-[11px] tracking-tight">
            {currentUser ? 'Account' : 'Sign in'}
          </span>
        </button>

      </div>
    </div>
  );
};
