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
    openLoginModal
  } = useMarketplace();

  const handleAccountClick = () => {
    if (!currentUser) {
      openLoginModal();
    } else {
      setCurrentPage('profile');
    }
  };

  return (
    <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-2 py-1.5 shadow-[0_-4px_25px_rgba(0,0,0,0.07)] md:hidden">
      <div className="flex items-center justify-around max-w-md mx-auto">
        
        {/* Explore / Home */}
        <button
          onClick={() => setCurrentPage('home')}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentPage === 'home' 
              ? 'text-[#00A896] font-bold' 
              : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Home className={`w-5 h-5 transition-transform ${currentPage === 'home' ? 'scale-110 text-[#00A896]' : ''}`} />
          <span className="text-[11px] mt-1 tracking-tight">Explore</span>
        </button>

        {/* Shops */}
        <button
          onClick={() => setCurrentPage('shops')}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentPage === 'shops' || currentPage === 'shop-detail'
              ? 'text-[#00A896] font-bold' 
              : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <Store className={`w-5 h-5 transition-transform ${currentPage === 'shops' || currentPage === 'shop-detail' ? 'scale-110 text-[#00A896]' : ''}`} />
          <span className="text-[11px] mt-1 tracking-tight">Shops</span>
        </button>

        {/* Orders / Live Tracking */}
        <button
          onClick={() => setCurrentPage('orders')}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentPage === 'orders' 
              ? 'text-[#00A896] font-bold' 
              : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          <div className="relative">
            <Clock className={`w-5 h-5 transition-transform ${currentPage === 'orders' ? 'scale-110 text-[#00A896]' : ''}`} />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#00A896] animate-ping" />
            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#00A896]" />
          </div>
          <span className="text-[11px] mt-1 tracking-tight">Orders</span>
        </button>

        {/* Cart Drawer Trigger */}
        <button
          onClick={() => setIsCartOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-3 rounded-xl text-gray-500 hover:text-gray-800 transition-all cursor-pointer relative"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            {cartTotalCount > 0 && (
              <span className="absolute -top-1.5 -right-2 bg-[#EF4444] text-white text-[10px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center ring-2 ring-white">
                {cartTotalCount}
              </span>
            )}
          </div>
          <span className="text-[11px] mt-1 tracking-tight">Cart</span>
        </button>

        {/* Account / Profile / Login */}
        <button
          onClick={handleAccountClick}
          className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all cursor-pointer ${
            currentPage === 'profile'
              ? 'text-[#00A896] font-bold'
              : 'text-gray-400 hover:text-gray-600'
          }`}
        >
          {currentUser?.avatar ? (
            <img
              src={currentUser.avatar}
              alt={currentUser.name}
              className={`w-5 h-5 rounded-full object-cover transition-transform ${
                currentPage === 'profile' ? 'ring-2 ring-[#00A896] scale-110' : 'ring-1 ring-gray-300'
              }`}
            />
          ) : (
            <UserIcon className={`w-5 h-5 transition-transform ${currentPage === 'profile' ? 'scale-110 text-[#00A896]' : ''}`} />
          )}
          <span className="text-[11px] mt-1 tracking-tight truncate max-w-[50px]">
            {currentUser ? 'Account' : 'Sign In'}
          </span>
        </button>

      </div>
    </div>
  );
};
