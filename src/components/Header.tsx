import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { 
  ShoppingCart, 
  Menu, 
  X, 
  MapPin, 
  ChevronDown, 
  Search, 
  Home, 
  Store, 
  Bike, 
  Flame, 
  Briefcase, 
  ShoppingBag,
  User as UserIcon,
  LogOut,
  ShieldCheck,
  ChevronRight,
  CircleHelp
} from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    currentPage, 
    setCurrentPage, 
    cartTotalCount, 
    setIsCartOpen,
    visitorCoordinates,
    visitorLocationStatus,
    requestVisitorLocation,
    globalSearch,
    setGlobalSearch,
    currentUser,
    openLoginModal,
    logoutUser,
    openShopApplicationModal,
    openRiderApplicationModal
  } = useMarketplace();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const locationLabel = visitorCoordinates
    ? 'Shops near you'
    : visitorLocationStatus === 'loading'
      ? 'Finding nearby shops…'
      : 'Find shops near me';

  const handleNav = (page: any) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentPage !== 'shops') {
      setCurrentPage('shops');
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      {/* Main Top Header */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3">
        <div className="flex items-center justify-between gap-2.5 sm:gap-6">
          
          {/* Logo */}
          <button 
            onClick={() => handleNav('home')}
            className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
          >
            <div className="w-9 h-9 rounded-xl bg-[#056B4E] flex items-center justify-center text-white shadow-xs transition-colors group-hover:bg-[#03523B]">
              <ShoppingBag className="w-4 h-4 text-white" />
            </div>

            <div className="leading-none">
              <div className="text-base sm:text-lg font-bold tracking-tight text-[#056B4E]">
                KORA
              </div>
              <div className="text-[10px] font-semibold tracking-[0.14em] text-slate-700 mt-0.5">
                MARKET
              </div>
            </div>
          </button>

          {/* Permission-based nearby shops */}
          <div className="hidden md:block shrink-0">
            <button
              onClick={requestVisitorLocation}
              disabled={visitorLocationStatus === 'loading'}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-[#056B4E]/30 rounded-xl text-xs font-semibold text-slate-700 hover:text-[#056B4E] transition-colors cursor-pointer"
            >
              <MapPin className="w-3.5 h-3.5 text-[#056B4E]" />
              <span>{locationLabel}</span>
            </button>
          </div>

          {/* Search Input for Desktop & Tablet */}
          <form 
            onSubmit={handleSearchSubmit} 
            className="flex-1 max-w-xl hidden sm:block"
          >
            <div className="relative flex items-center">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search shops, groceries, electronics, fashion..."
                className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white border border-slate-200 focus:border-[#056B4E] rounded-xl text-xs sm:text-sm text-slate-800 placeholder-slate-400 outline-none transition-colors"
              />
            </div>
          </form>

          {/* Right Action buttons: Account / Login, Cart, Mobile Menu */}
          <div className="flex items-center space-x-1.5 sm:space-x-3 shrink-0">
            
            {/* Account / Login Trigger */}
            <div className="relative">
              {currentUser ? (
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center space-x-2 px-2.5 py-1.5 rounded-full hover:bg-gray-100 transition-colors cursor-pointer text-left"
                >
                  {currentUser.avatar ? (
                    <img
                      src={currentUser.avatar}
                      alt={currentUser.name}
                      className="w-7 h-7 rounded-full object-cover ring-2 ring-[#056B4E]/30"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-[#056B4E] text-white text-xs font-extrabold flex items-center justify-center ring-2 ring-[#056B4E]/25">
                      {(currentUser.name || 'U').trim().charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="hidden lg:block leading-tight">
                    <div className="text-xs font-bold text-gray-800 truncate max-w-[100px]">
                      {currentUser.name}
                    </div>
                    <div className="text-[10px] font-semibold text-[#056B4E] uppercase">
                      {currentUser.role === 'client' ? 'Shopper' : currentUser.role === 'seller' ? 'Shop Owner' : 'Super Admin'}
                    </div>
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-gray-400 hidden lg:block" />
                </button>
              ) : (
                <button
                  onClick={() => openLoginModal()}
                  className="text-xs font-bold text-gray-700 hover:text-[#056B4E] px-3 py-2 transition-colors cursor-pointer flex items-center space-x-1"
                >
                  <UserIcon className="w-4 h-4 text-gray-500" />
                  <span className="hidden sm:inline">Sign In</span>
                </button>
              )}

              {/* User Dropdown */}
              {userMenuOpen && currentUser && (
                <div 
                  className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in zoom-in-95 duration-100"
                  onClick={() => setUserMenuOpen(false)}
                >
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-gray-900">{currentUser.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{currentUser.email}</p>
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#EAF8F2] text-[#056B4E]">
                      {currentUser.role === 'client' ? 'Customer Account' : currentUser.role === 'seller' ? 'Shop Merchant' : 'Platform Admin'}
                    </span>
                  </div>

                  <div className="py-1">
                    <button
                      onClick={() => handleNav('orders')}
                      className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                    >
                      <Bike className="w-3.5 h-3.5 text-[#056B4E]" />
                      <span>My Orders & Live Tracking</span>
                    </button>

                    {currentUser.role === 'seller' && (
                      <button
                        onClick={() => handleNav('seller')}
                        className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                      >
                        <Store className="w-3.5 h-3.5 text-blue-600" />
                        <span>Shop Dashboard</span>
                      </button>
                    )}

                    {currentUser.role === 'admin' && (
                      <button
                        onClick={() => handleNav('admin')}
                        className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-purple-600" />
                        <span>Super Admin Portal</span>
                      </button>
                    )}

                    {currentUser.role === 'client' && (
                      <>
                        <button
                          onClick={openShopApplicationModal}
                          className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                        >
                          <Store className="w-3.5 h-3.5 text-blue-600" />
                          <span>
                            {currentUser.shopApplicationStatus
                              ? `Shop application: ${currentUser.shopApplicationStatus}`
                              : 'Apply to open a shop'}
                          </span>
                        </button>
                        <button
                          onClick={openRiderApplicationModal}
                          className="w-full text-left px-4 py-2 text-xs text-gray-700 hover:bg-gray-50 flex items-center space-x-2"
                        >
                          <Bike className="w-3.5 h-3.5 text-[#056B4E]" />
                          <span>
                            {currentUser.riderApplicationStatus
                              ? `Rider application: ${currentUser.riderApplicationStatus}`
                              : 'Apply to become a rider'}
                          </span>
                        </button>
                      </>
                    )}
                  </div>

                  <div className="border-t border-gray-100 pt-1">
                    <button
                      onClick={logoutUser}
                      className="w-full text-left px-4 py-2 text-xs text-rose-600 hover:bg-rose-50 flex items-center space-x-2 font-semibold"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* "Become a Seller" Button */}
            <button
              onClick={openShopApplicationModal}
              className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#056B4E] transition-colors hover:border-[#056B4E]/30 hover:bg-emerald-50 cursor-pointer"
            >
              <Briefcase className="w-3.5 h-3.5" />
              <span>Sell on Kora</span>
            </button>
            <button
              onClick={openRiderApplicationModal}
              className="hidden xl:flex items-center gap-1 px-2 py-2 text-xs font-semibold text-slate-600 transition-colors hover:text-[#056B4E] cursor-pointer"
            >
              <Bike className="h-3.5 w-3.5" />
              <span>Become a rider</span>
            </button>

            {/* Shopping Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative inline-flex h-10 items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 text-[#056B4E] shadow-sm transition hover:border-emerald-200 hover:bg-emerald-100 cursor-pointer"
              title="Shopping Cart"
              aria-label={`Shopping cart, ${cartTotalCount} items`}
            >
              <span className="relative grid h-7 w-7 place-items-center rounded-lg bg-white shadow-xs">
                <ShoppingCart className="w-[18px] h-[18px]" />
                {cartTotalCount > 0 && (
                  <span className="absolute -right-2 -top-2 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#F06522] px-1 text-[10px] font-extrabold text-white ring-2 ring-emerald-50">
                    {cartTotalCount}
                  </span>
                )}
              </span>
              <span className="hidden text-xs font-bold sm:inline">Cart</span>
            </button>

            {/* Mobile Hamburger toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="sm:hidden p-1.5 text-gray-700 hover:text-[#056B4E] rounded-lg cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>

        </div>

        {/* Mobile Search Bar visible on phone screens */}
        <div className="mt-2 sm:hidden">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search className="w-4 h-4 text-gray-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search products, groceries, shops..."
              className="w-full pl-9 pr-3.5 py-2 bg-[#F1F5F9] focus:bg-white border border-transparent focus:border-[#056B4E] rounded-full text-xs text-gray-800 placeholder-gray-400 outline-none transition-all shadow-inner"
            />
          </form>
        </div>
      </div>

      {/* Client Sub-Navigation Bar (Teal Bar) */}
      <div className="bg-white border-t border-gray-100 text-xs font-medium text-slate-600">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center space-x-1 sm:space-x-2 h-12 overflow-x-auto no-scrollbar">
            
            {/* Nav items for Client */}
            <button
              onClick={() => handleNav('home')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-md shrink-0 transition-colors cursor-pointer ${
                currentPage === 'home'
                  ? 'bg-[#EAF8F2] text-[#056B4E] font-bold'
                  : 'text-slate-600 hover:text-[#056B4E] hover:bg-slate-50'
              }`}
            >
              <Home className="w-3.5 h-3.5" />
              <span>Home</span>
            </button>

            <button
              onClick={() => handleNav('shops')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-md shrink-0 transition-colors cursor-pointer ${
                currentPage === 'shops'
                  ? 'bg-[#EAF8F2] text-[#056B4E] font-bold'
                  : 'text-slate-600 hover:text-[#056B4E] hover:bg-slate-50'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Shops</span>
            </button>

            <button
              onClick={() => handleNav('orders')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-md shrink-0 transition-colors cursor-pointer ${
                currentPage === 'orders'
                  ? 'bg-[#EAF8F2] text-[#056B4E] font-bold'
                  : 'text-slate-600 hover:text-[#056B4E] hover:bg-slate-50'
              }`}
            >
              <Bike className="w-3.5 h-3.5" />
              <span>Orders</span>
            </button>

            <button
              onClick={() => handleNav('help')}
              className={`flex items-center space-x-1 px-3 py-1 rounded-md shrink-0 transition-colors cursor-pointer ${
                currentPage === 'help'
                  ? 'bg-[#EAF8F2] text-[#056B4E] font-bold'
                  : 'text-slate-600 hover:text-[#056B4E] hover:bg-slate-50'
              }`}
            >
              <CircleHelp className="w-3.5 h-3.5" />
              <span>How it works</span>
            </button>

            <button
              onClick={() => {
                handleNav('home');
                setTimeout(() => {
                  document.getElementById('popular-section')?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
              }}
              className="ml-auto hidden lg:flex items-center space-x-1 px-2 py-2 rounded-lg shrink-0 text-[11px] text-slate-400 hover:text-[#056B4E] hover:bg-slate-50 cursor-pointer"
            >
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>Hot Deals</span>
            </button>

          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu (Redesigned with SaaS Emerald Styling & Click-Outside) */}
      {mobileMenuOpen && (
        <>
          <div 
            className="fixed inset-0 z-40 bg-black/35 backdrop-blur-[1px] sm:hidden animate-in fade-in duration-150"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="sm:hidden absolute top-full left-0 right-0 z-50 max-h-[calc(100dvh-13rem)] overflow-y-auto overscroll-contain bg-white border-b border-gray-100 shadow-2xl px-4 pt-4 pb-24 space-y-3 animate-in slide-in-from-top-2 duration-150 rounded-b-3xl">
            
            {/* Delivery Location Header Pill */}
            <div className="p-3 rounded-2xl bg-gray-50 border border-gray-100 flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-xl bg-[#EAF8F2] text-[#056B4E] flex items-center justify-center shadow-xs">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-[10px] uppercase font-bold text-gray-400">Delivery Location</div>
                  <div className="text-xs font-bold text-gray-900">{locationLabel}</div>
                </div>
              </div>
              <button type="button" onClick={requestVisitorLocation} disabled={visitorLocationStatus === 'loading'} className="text-[10px] font-bold text-[#056B4E] bg-[#EAF8F2] px-2.5 py-1 rounded-full border border-[#056B4E]/20 disabled:opacity-60">
                {visitorCoordinates ? 'Location ready' : visitorLocationStatus === 'loading' ? 'Finding shops…' : 'Use my location'}
              </button>
            </div>

            {/* Navigation Buttons (Sleek Icon Containers, Zero Emojis) */}
            <div className="space-y-1.5">
              <button
                onClick={() => handleNav('home')}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  currentPage === 'home'
                    ? 'bg-[#056B4E] text-white shadow-xs'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                    currentPage === 'home' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    <Home className="w-3.5 h-3.5" />
                  </div>
                  <span>Home Marketplace</span>
                </div>
                <ChevronRight className={`w-4 h-4 ${currentPage === 'home' ? 'text-white' : 'text-gray-300'}`} />
              </button>

              <button
                onClick={() => handleNav('shops')}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  currentPage === 'shops'
                    ? 'bg-[#056B4E] text-white shadow-xs'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                    currentPage === 'shops' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <span>Explore Verified Shops</span>
                </div>
                <ChevronRight className={`w-4 h-4 ${currentPage === 'shops' ? 'text-white' : 'text-gray-300'}`} />
              </button>

              <button
                onClick={() => handleNav('orders')}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  currentPage === 'orders'
                    ? 'bg-[#056B4E] text-white shadow-xs'
                    : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${
                    currentPage === 'orders' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'
                  }`}>
                    <Bike className="w-3.5 h-3.5" />
                  </div>
                  <span>Orders & Rider Tracking</span>
                </div>
                <ChevronRight className={`w-4 h-4 ${currentPage === 'orders' ? 'text-white' : 'text-gray-300'}`} />
              </button>

              <button
                onClick={() => handleNav('help')}
                className={`w-full text-left px-3.5 py-2.5 rounded-2xl text-xs font-bold flex items-center justify-between transition-all cursor-pointer ${
                  currentPage === 'help' ? 'bg-[#056B4E] text-white shadow-xs' : 'text-gray-700 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  <div className={`w-7 h-7 rounded-xl flex items-center justify-center ${currentPage === 'help' ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-600'}`}>
                    <CircleHelp className="w-3.5 h-3.5" />
                  </div>
                  <span>How Kora works & Help</span>
                </div>
                <ChevronRight className={`w-4 h-4 ${currentPage === 'help' ? 'text-white' : 'text-gray-300'}`} />
              </button>
            </div>
            
            {/* Partner Applications */}
            <div className="pt-2 border-t border-gray-100 space-y-2">
              <div className="text-[10px] uppercase font-bold text-gray-400 tracking-wider px-1">
                Partner Applications
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openShopApplicationModal();
                  }}
                  className="p-3 rounded-2xl text-left bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-100 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="w-7 h-7 rounded-xl bg-[#056B4E] text-white flex items-center justify-center shadow-xs">
                    <Store className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xs font-bold text-gray-900 leading-tight">Register Shop</div>
                  <div className="text-[10px] text-gray-500">Apply to sell products</div>
                </button>

                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openRiderApplicationModal();
                  }}
                  className="p-3 rounded-2xl text-left bg-teal-50/70 hover:bg-teal-50 border border-teal-100 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="w-7 h-7 rounded-xl bg-[#056B4E] text-white flex items-center justify-center shadow-xs">
                    <Bike className="w-3.5 h-3.5" />
                  </div>
                  <div className="text-xs font-bold text-gray-900 leading-tight">Become Rider</div>
                  <div className="text-[10px] text-gray-500">Motorcycle dispatch</div>
                </button>
              </div>
            </div>

          </div>
        </>
      )}
    </header>
  );
};
