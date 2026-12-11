import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ShopImage } from '../components/ShopImage';
import { 
  ShoppingBag, 
  Store, 
  Bike, 
  ShieldCheck, 
  Star, 
  ArrowRight, 
  ShoppingCart,
  CheckCircle2,
  Laptop,
  Shirt,
  Home,
  Sparkles,
  CupSoda,
  Heart,
  Headphones
} from 'lucide-react';

export const HomePage: React.FC = () => {
  const { 
    setCurrentPage, 
    navigateToShop, 
    shops, 
    products, 
    addToCart, 
    setActiveCategory,
    openShopApplicationModal,
    openRiderApplicationModal,
    currentUser
  } = useMarketplace();

  const publicShops = shops.filter((shop) => shop.status === 'Active' && shop.isVerified);
  const publicShopIds = new Set(publicShops.map((shop) => shop.id));
  const popularProducts = products
    .filter((product) => product.isPopular && product.status === 'Enabled' && publicShopIds.has(product.shopId))
    .slice(0, 4);

  // Categories matching image
  const categoriesList = [
    { id: 'Groceries', label: 'Groceries', icon: ShoppingBag, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { id: 'Electronics', label: 'Electronics', icon: Laptop, color: 'text-blue-600', bg: 'bg-blue-50' },
    { id: 'Fashion', label: 'Fashion', icon: Shirt, color: 'text-teal-600', bg: 'bg-teal-50' },
    { id: 'Home', label: 'Home', icon: Home, color: 'text-sky-600', bg: 'bg-sky-50' },
    { id: 'Beauty', label: 'Beauty', icon: Sparkles, color: 'text-pink-600', bg: 'bg-pink-50' },
    { id: 'Drinks', label: 'Drinks', icon: CupSoda, color: 'text-emerald-500', bg: 'bg-emerald-50' },
  ];

  return (
    <div className="space-y-8 sm:space-y-10 pb-20 sm:pb-16">
      
      {/* Hero Banner Section (Clean, Compact, Customer-First) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div className="relative rounded-[1.75rem] sm:rounded-[2rem] overflow-hidden bg-gradient-to-br from-[#F2FBF7] via-[#EAF8F2] to-[#D7F0E9] border border-emerald-900/10 shadow-sm">
          <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-white/35 blur-3xl pointer-events-none" />
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 sm:gap-8 items-center p-5 sm:p-8 lg:p-10 relative z-10">
            
            {/* Left Content - Direct, punchy, no AI fluff */}
            <div className="md:col-span-7 space-y-2 sm:space-y-3">
              <div className="inline-flex items-center space-x-1.5 bg-white/90 backdrop-blur-xs px-3 py-1.5 rounded-full text-[11px] font-extrabold uppercase tracking-wide text-[#056B4E] border border-emerald-900/10 shadow-sm">
                <span className="w-1.5 h-1.5 rounded-full bg-[#00A896] animate-pulse"></span>
                <span>Shop local · Delivered to your door</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-[#102A22] tracking-tight leading-[1.08]">
                Everything you need, <br />
                from shops <span className="text-[#00A896] relative inline-block">
                  near you
                  <svg className="absolute -bottom-1 sm:-bottom-2 left-0 w-full text-[#F59E0B]" viewBox="0 0 100 20" preserveAspectRatio="none">
                  <path d="M0,15 Q50,0 100,15" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                  </svg>
                </span>
              </h1>

              <p className="max-w-xl text-sm sm:text-base leading-relaxed text-slate-600">
                Discover trusted shops around Musanze and Kigali, find what you need, and get it delivered by a local rider.
              </p>

              <div className="pt-1 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setCurrentPage('shops');
                  }}
                  className="inline-flex items-center gap-2 bg-[#056B4E] hover:bg-[#03523B] text-white px-5 py-3 rounded-xl font-bold text-sm shadow-lg shadow-emerald-900/15 transition-all hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Start shopping</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => document.getElementById('local-shops-section')?.scrollIntoView({ behavior: 'smooth' })}
                  className="inline-flex items-center gap-2 bg-white/75 hover:bg-white text-slate-700 px-4 py-3 rounded-xl font-bold text-sm border border-white transition-colors cursor-pointer"
                >
                  <Store className="w-4 h-4 text-[#056B4E]" />
                  <span>Meet local shops</span>
                </button>
              </div>

              {/* Crisp commerce badges */}
              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-gray-700">
                <div className="flex items-center space-x-1.5 bg-white/70 px-2.5 py-1 rounded-full border border-gray-100">
                  <Bike className="w-3.5 h-3.5 text-[#00A896]" />
                  <span>Express Motorbike Dispatch</span>
                </div>
                <div className="flex items-center space-x-1.5 bg-white/70 px-2.5 py-1 rounded-full border border-gray-100">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#00A896]" />
                  <span>Verified Rwandan Stores</span>
                </div>
              </div>

              {/* Action Buttons for Becoming a Rider or Shop Partner */}
              <div className="pt-2 sm:pt-3 flex flex-wrap items-center gap-2.5 sm:gap-3 border-t border-emerald-900/10 mt-3">
                <span className="w-full text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Join the Kora community</span>
                <button
                  type="button"
                  onClick={openShopApplicationModal}
                  className="inline-flex items-center space-x-2 bg-white hover:bg-emerald-50 text-[#056B4E] border border-emerald-800/15 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <Store className="w-4 h-4 text-[#056B4E] shrink-0" />
                  <span>
                    {currentUser?.shopApplicationStatus
                      ? `Shop Status: ${currentUser.shopApplicationStatus}`
                      : 'Register Your Shop'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={openRiderApplicationModal}
                  className="inline-flex items-center space-x-2 bg-transparent hover:bg-white/70 text-slate-600 border border-slate-300 px-4 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
                >
                  <Bike className="w-4 h-4 text-[#00A896] shrink-0" />
                  <span>
                    {currentUser?.riderApplicationStatus
                      ? `Rider Status: ${currentUser.riderApplicationStatus}`
                      : 'Become a Delivery Rider'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Hero Image */}
            <div className="md:col-span-5 relative flex justify-center">
              <div className="relative w-full max-w-md h-52 sm:h-64 lg:h-72 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xl border-4 border-white/80">
                <img
                  src="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80"
                  alt="Kora Market Rwanda Delivery Rider and Fresh Groceries"
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>

                {/* Badge Overlay */}
                <div className="absolute top-2.5 right-2.5 bg-[#00A896]/95 backdrop-blur-md text-white px-2.5 py-0.5 rounded-full shadow-xs text-[10px] sm:text-xs font-bold flex items-center space-x-1 border border-white/20">
                  <Heart className="w-3 h-3 fill-white text-white" />
                  <span>Shop Local Rwanda</span>
                </div>

                {/* Rider Label at bottom */}
                <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between text-white text-[10px] sm:text-xs">
                  <div className="bg-black/60 backdrop-blur-md px-2.5 py-0.5 rounded-lg border border-white/20">
                    <span className="font-bold text-[#2DD4BF]">KORA RIDER</span> · Express Delivery
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Category Icons Row (Swipeable on Mobile) */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl p-3 sm:p-4 border border-gray-100 shadow-xs">
          <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pb-1">
            {categoriesList.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  onClick={() => {
                    setActiveCategory(cat.id);
                    setCurrentPage('shops');
                  }}
                  className="flex items-center space-x-2 px-3 py-2 rounded-xl hover:bg-gray-50 border border-gray-100 transition-all cursor-pointer shrink-0 group active:scale-95"
                >
                  <div className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg ${cat.bg} ${cat.color} flex items-center justify-center group-hover:scale-105 transition-transform shrink-0`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-bold text-gray-800 whitespace-nowrap">
                    {cat.label}
                  </span>
                </button>
              );
            })}

            {/* View All Button */}
            <button
              onClick={() => {
                setActiveCategory('All');
                setCurrentPage('shops');
              }}
              className="flex items-center space-x-1 px-3 py-2 rounded-xl bg-[#E6F7F5] hover:bg-[#d0f2ee] text-[#00A896] text-xs font-bold transition-colors cursor-pointer shrink-0 ml-auto whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* "Popular near you" Section (2-Column Grid on Mobile for Great UX) */}
      <section id="popular-section" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
            <h2 className="text-lg sm:text-2xl font-black text-[#0F172A] tracking-tight">
              Popular near you
            </h2>
          </div>
          <button
            onClick={() => setCurrentPage('shops')}
            className="text-xs sm:text-sm font-bold text-[#00A896] hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <span>See all products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Products Grid or Empty State */}
        {popularProducts.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-gray-100 text-center space-y-2.5">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-50 text-[#00A896] flex items-center justify-center">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-gray-900">No products available yet</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Real products will appear here as soon as registered and approved shops add their items to Kora Market.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setCurrentPage('shops');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#03523B]"
            >
              Browse shops <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5">
            {popularProducts.map((product) => (
              <div
                key={product.id}
                className="bg-white rounded-2xl sm:rounded-3xl p-2.5 sm:p-4 border border-gray-100 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Product Photo Container */}
                  <div className="relative w-full h-32 sm:h-44 rounded-xl sm:rounded-2xl overflow-hidden bg-gray-50 flex items-center justify-center p-2 mb-2 sm:mb-3">
                    <img
                      src={product.image || undefined}
                      alt={product.name}
                      className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                    {product.discount && (
                      <span className="absolute top-2 left-2 bg-[#EF4444] text-white text-[9px] sm:text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-xs">
                        {product.discount}
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 text-[10px] font-semibold text-gray-500 bg-white/90 px-1.5 py-0.5 rounded-md hidden sm:inline-block">
                      {product.category}
                    </span>
                  </div>

                  {/* Product Meta */}
                  <div className="space-y-0.5 sm:space-y-1">
                    <div className="text-[10px] text-gray-400 truncate">{product.shopName}</div>
                    <h3 className="text-xs sm:text-sm font-bold text-gray-900 group-hover:text-[#00A896] transition-colors leading-snug line-clamp-2 h-8 sm:h-10">
                      {product.name}
                    </h3>

                    <div className="flex items-center space-x-1 text-[11px] sm:text-xs">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      <span className="font-bold text-gray-800">{product.rating}</span>
                      <span className="text-gray-400">({product.reviewsCount})</span>
                    </div>

                    <div className="text-xs sm:text-base font-extrabold text-[#0F172A] pt-0.5">
                      {product.price.toLocaleString()} RWF
                    </div>
                  </div>
                </div>

                {/* Add to Cart Button */}
                <div className="pt-2 sm:pt-3">
                  <button
                    onClick={() => addToCart(product)}
                    className="w-full bg-[#00A896] hover:bg-[#008B7A] text-white font-bold py-1.5 sm:py-2.5 px-2 rounded-xl sm:rounded-full text-[11px] sm:text-xs transition-all shadow-xs flex items-center justify-center space-x-1 cursor-pointer active:scale-95"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>Add to Cart</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* "Shop local" Section */}
      <section id="local-shops-section" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <div className="flex items-center space-x-2">
            <span className="w-1.5 h-5 sm:h-6 bg-[#00A896] rounded-full"></span>
            <h2 className="text-lg sm:text-2xl font-black text-[#0F172A] tracking-tight">
              Shop local in Rwanda
            </h2>
          </div>
          <button
            onClick={() => setCurrentPage('shops')}
            className="text-xs sm:text-sm font-bold text-[#00A896] hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <span>Explore more shops</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Shops Grid or Empty State */}
        {publicShops.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-gray-100 text-center space-y-3">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-teal-50 text-[#00A896] flex items-center justify-center">
              <Store className="w-6 h-6" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-gray-900">No verified shops listed yet</h3>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Are you a merchant or store owner in Musanze, Kigali, or across Rwanda? Register your shop to sell to thousands of local customers.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={openShopApplicationModal}
                className="inline-flex items-center space-x-1.5 bg-[#00A896] hover:bg-[#008B7A] text-white px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Register Your Shop</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setCurrentPage('shops');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-bold text-gray-700 transition hover:bg-gray-50"
              >
                Browse marketplace <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-5">
            {publicShops.slice(0, 3).map((shop) => (
              <div
                key={shop.id}
                onClick={() => navigateToShop(shop.id)}
                className="bg-white rounded-2xl sm:rounded-3xl overflow-hidden border border-gray-100 shadow-xs hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  {/* Storefront Image */}
                  <div className="h-36 sm:h-44 w-full overflow-hidden relative">
                    <ShopImage
                      src={shop.image}
                      name={shop.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent"></div>
                    
                    {shop.isVerified && (
                      <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md text-[#00A896] px-2 py-0.5 rounded-full text-[10px] sm:text-xs font-bold flex items-center space-x-1 shadow-sm">
                        <CheckCircle2 className="w-3 h-3 text-[#00A896]" />
                        <span>Verified</span>
                      </div>
                    )}

                    <div className="absolute bottom-2.5 right-2.5 bg-black/60 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md font-semibold">
                      {shop.openHours}
                    </div>
                  </div>

                  {/* Shop Details */}
                  <div className="p-3.5 sm:p-4 space-y-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm sm:text-base font-bold text-gray-900 group-hover:text-[#00A896] transition-colors truncate">
                        {shop.name}
                      </h3>
                      <div className="flex items-center space-x-1 text-xs shrink-0">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="font-bold text-gray-800">{shop.rating}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-gray-500 truncate">{shop.tagline || shop.location}</p>
                    <p className="text-[11px] text-[#00A896] font-semibold">{shop.promoBadge}</p>
                  </div>
                </div>

                {/* Visit Shop Button */}
                <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4">
                  <button
                    className="w-full bg-[#00A896] group-hover:bg-[#008B7A] text-white font-bold py-2 px-3 rounded-xl sm:rounded-full text-xs transition-colors flex items-center justify-center space-x-1.5"
                  >
                    <span>Visit Shop Products</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Feature Strip */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="bg-[#EBF9F7] rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-[#00A896]/20 flex flex-col lg:flex-row items-center justify-between gap-5 sm:gap-6">
          
          {/* Features Row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 w-full lg:w-3/4">
            <div className="flex items-center space-x-2 sm:space-x-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#00A896] flex items-center justify-center shadow-xs shrink-0">
                <Store className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 leading-tight">Local Shops</h4>
                <p className="text-[10px] text-gray-500">Musanze & Kigali</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#00A896] flex items-center justify-center shadow-xs shrink-0">
                <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 leading-tight">Secure Pay</h4>
                <p className="text-[10px] text-gray-500">MoMo & Cards</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#00A896] flex items-center justify-center shadow-xs shrink-0">
                <Bike className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 leading-tight">Fast Delivery</h4>
                <p className="text-[10px] text-gray-500">Express Rider</p>
              </div>
            </div>

            <div className="flex items-center space-x-2 sm:space-x-2.5">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-white text-[#00A896] flex items-center justify-center shadow-xs shrink-0">
                <Headphones className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <div>
                <h4 className="text-[11px] sm:text-xs font-bold text-gray-900 leading-tight">Local Support</h4>
                <p className="text-[10px] text-gray-500">24/7 Helpline</p>
              </div>
            </div>
          </div>

          {/* Right KORA MARKET badge callout */}
          <div 
            onClick={() => setCurrentPage('shops')}
            className="w-full lg:w-1/4 bg-gradient-to-r from-[#00A896] to-[#028090] text-white p-3.5 sm:p-4 rounded-xl sm:rounded-2xl flex items-center justify-between shadow-sm cursor-pointer hover:shadow-md transition-all group"
          >
            <div>
              <div className="text-xs sm:text-sm font-extrabold tracking-wide">KORA MARKET</div>
              <div className="text-[11px] text-white/90">Shop · Order · Deliver</div>
            </div>
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-[#00A896] flex items-center justify-center group-hover:translate-x-1 transition-transform">
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 font-bold" />
            </div>
          </div>

        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2">
        <div className="border-t border-gray-200 pt-4 pb-6 flex flex-col sm:flex-row items-center justify-between text-xs text-gray-500 gap-2 sm:gap-3">
          <p>© 2026 KORA MARKET Rwanda. All rights reserved.</p>
          <div className="flex items-center space-x-3 text-[11px] sm:text-xs">
            <button onClick={() => setCurrentPage('help')} className="hover:text-gray-900 cursor-pointer">How Kora works · Help & policies</button>
          </div>
        </div>
      </footer>

    </div>
  );
};
