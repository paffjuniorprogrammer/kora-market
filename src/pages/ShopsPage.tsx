import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Search, Star, MapPin, CheckCircle2, ArrowRight, Store } from 'lucide-react';
import { ShopImage } from '../components/ShopImage';
import { shopDistanceKm, sortShopsByDistance } from '../lib/geo';

export const ShopsPage: React.FC = () => {
  const { 
    shops, 
    products,
    navigateToShop, 
    globalSearch, 
    setGlobalSearch, 
    activeCategory, 
    setActiveCategory,
    setCurrentPage,
    openShopApplicationModal,
    visitorCoordinates,
    nearbyShopOrder,
    visitorLocationStatus,
    requestVisitorLocation,
    backendStatus
  } = useMarketplace();

  const [minPrice, setMinPrice] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');

  const categories = ['All', 'Groceries', 'Fashion', 'Electronics', 'Home', 'Beauty', 'Drinks'];
  const parsedMinPrice = minPrice.trim() !== '' && Number.isFinite(Number(minPrice)) ? Math.max(0, Number(minPrice)) : null;
  const parsedMaxPrice = maxPrice.trim() !== '' && Number.isFinite(Number(maxPrice)) ? Math.max(0, Number(maxPrice)) : null;
  const hasPriceFilter = parsedMinPrice !== null || parsedMaxPrice !== null;
  const hasActiveFilters = Boolean(globalSearch.trim()) || activeCategory !== 'All' || hasPriceFilter;

  const filteredShops = sortShopsByDistance(shops.filter((shop) => shop.status === 'Active' && shop.isVerified), visitorCoordinates, nearbyShopOrder).filter((shop) => {
    const matchesSearch = 
      shop.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
      shop.location.toLowerCase().includes(globalSearch.toLowerCase()) ||
      shop.category.toLowerCase().includes(globalSearch.toLowerCase());
    
    const matchesCat = activeCategory === 'All' || shop.category.toLowerCase() === activeCategory.toLowerCase();

    const matchesPrice = !hasPriceFilter || products.some((product) => {
      if (product.shopId !== shop.id || product.status !== 'Enabled') return false;
      if (parsedMinPrice !== null && product.price < parsedMinPrice) return false;
      if (parsedMaxPrice !== null && product.price > parsedMaxPrice) return false;
      return true;
    });

    return matchesSearch && matchesCat && matchesPrice;
  });

  return (
    <div className="market-page space-y-6 pb-24">
      {/* Title */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#056B4E]">Kora Market · Shop directory</p>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-950 sm:text-3xl">
            {visitorCoordinates ? 'Shops near you' : 'Find your next favourite shop'}
          </h1>
          <p className="max-w-2xl text-xs leading-5 text-slate-500 sm:text-sm">
            {visitorCoordinates ? 'Sorted by distance from your device. Your location stays on this device.' : 'Browse verified local shops, or share your location to find nearby places.'}
          </p>
        </div>
        <div className="flex w-full shrink-0 sm:w-auto">
          <button type="button" onClick={requestVisitorLocation} disabled={visitorLocationStatus === 'loading'} className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-[#056B4E]/40 hover:bg-emerald-50 hover:text-[#056B4E] disabled:opacity-60 sm:w-auto cursor-pointer">
            <MapPin className="h-4 w-4 text-[#056B4E]" />
            {visitorCoordinates ? 'Update location' : visitorLocationStatus === 'loading' ? 'Finding shops…' : 'Find shops near me'}
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="market-card p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          {/* Search Input */}
          <div className="md:col-span-6 space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Search shops
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search by shop name, category, or location..."
                className="w-full pl-9 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Min price */}
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Min product price (RWF)
            </label>
            <input
              type="number"
              min="0"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="Any"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
            />
          </div>

          {/* Max price */}
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold text-slate-700">
              Max product price (RWF)
            </label>
            <input
              type="number"
              min="0"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Any"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-1">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#056B4E] text-white'
                    : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-[#056B4E]/40 hover:text-[#056B4E]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Count Indicator */}
      <div className="flex items-center justify-between text-xs text-slate-500 font-medium px-1">
        <span>{backendStatus === 'connecting' ? 'Loading shops…' : `${filteredShops.length} ${filteredShops.length === 1 ? 'shop' : 'shops'} found`}</span>
        {hasActiveFilters && (
          <button 
            onClick={() => {
              setGlobalSearch('');
              setActiveCategory('All');
              setMinPrice('');
              setMaxPrice('');
          }}
            className="text-[#056B4E] font-semibold hover:underline cursor-pointer"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Shops Grid with Real Photos & Verified Badges or Empty State */}
      {filteredShops.length === 0 ? (
        backendStatus === 'connecting' ? (
          <div role="status" className="market-card flex min-h-40 items-center justify-center gap-3 p-6 text-sm font-medium text-slate-500">
            <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-100 border-t-[#056B4E]" />
            Loading verified local shops…
          </div>
        ) : <div className="bg-white rounded-2xl p-8 sm:p-12 border border-slate-200 text-center space-y-3">
          <div className="w-12 h-12 mx-auto rounded-xl bg-emerald-50 text-[#056B4E] flex items-center justify-center">
            <Store className="w-6 h-6" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-slate-900">No shops found</h3>
          <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
            {hasActiveFilters
              ? 'No verified shops match those filters. Clear them to see all available shops.'
              : 'No verified shops are listed yet. You can return to the marketplace or apply to open a shop.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            {hasActiveFilters ? (
              <button
                onClick={() => {
                  setGlobalSearch('');
                  setActiveCategory('All');
                  setMinPrice('');
                  setMaxPrice('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#03523B] cursor-pointer"
              >
                Clear search and filters
              </button>
            ) : (
              <>
                <button
                  onClick={() => setCurrentPage('home')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#03523B] cursor-pointer"
                >
                  Back to marketplace
                </button>
                <button
                  onClick={openShopApplicationModal}
                  className="inline-flex items-center space-x-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-[#056B4E] transition-colors hover:bg-emerald-50 cursor-pointer"
                >
                  <Store className="w-4 h-4" />
                  <span>Register your shop</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredShops.map((shop) => (
            <div
              key={shop.id}
              onClick={() => navigateToShop(shop.id)}
              className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-md transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                {/* Storefront Image */}
                <div className="h-44 w-full overflow-hidden relative bg-slate-100">
                  <ShopImage
                    src={shop.image}
                    name={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent"></div>

                  {shop.isVerified && (
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-[#056B4E] px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 shadow-xs">
                      <CheckCircle2 className="w-3 h-3 text-[#056B4E]" />
                      <span>Verified</span>
                    </div>
                  )}

                  {shop.promoBadge && (
                    <span className="absolute bottom-3 left-3 bg-[#056B4E] text-white text-[11px] font-semibold px-2.5 py-0.5 rounded-md shadow-xs">
                      {shop.promoBadge}
                    </span>
                  )}
                </div>

                {/* Title & Info */}
                <div className="p-4 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-[#056B4E] transition-colors leading-tight">
                      {shop.name}
                    </h3>
                    <div className="flex items-center gap-1 bg-amber-50 px-2 py-0.5 rounded-md text-xs font-semibold text-amber-700 shrink-0">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>{shop.rating}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{shop.location}</span>
                  </div>
                  {visitorCoordinates && shopDistanceKm(shop, visitorCoordinates) !== null && <p className="text-xs font-semibold text-[#056B4E]">{shopDistanceKm(shop, visitorCoordinates)!.toFixed(1)} km away</p>}

                  <p className="text-xs text-slate-500">
                    {shop.category} · {shop.reviewsCount} reviews · {shop.productsCount} products
                  </p>
                </div>
              </div>

              {/* Visit Shop Button */}
              <div className="px-4 pb-4">
                <button className="w-full bg-[#056B4E] group-hover:bg-[#03523B] text-white font-semibold py-2.5 px-4 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5">
                  <span>Visit shop</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
