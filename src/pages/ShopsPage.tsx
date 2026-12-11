import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Search, Star, MapPin, CheckCircle2, ArrowRight, Store } from 'lucide-react';
import { ShopImage } from '../components/ShopImage';

export const ShopsPage: React.FC = () => {
  const { 
    shops, 
    navigateToShop, 
    globalSearch, 
    setGlobalSearch, 
    activeCategory, 
    setActiveCategory,
    setCurrentPage,
    openShopApplicationModal 
  } = useMarketplace();

  const [minPrice, setMinPrice] = useState<string>('0');
  const [maxPrice, setMaxPrice] = useState<string>('500000');

  const categories = ['All', 'Groceries', 'Fashion', 'Electronics', 'Home', 'Beauty', 'Drinks'];
  const hasActiveFilters = Boolean(globalSearch.trim()) || activeCategory !== 'All';

  const filteredShops = shops.filter((shop) => shop.status === 'Active' && shop.isVerified).filter((shop) => {
    const matchesSearch = 
      shop.name.toLowerCase().includes(globalSearch.toLowerCase()) ||
      shop.location.toLowerCase().includes(globalSearch.toLowerCase()) ||
      shop.category.toLowerCase().includes(globalSearch.toLowerCase());
    
    const matchesCat = activeCategory === 'All' || shop.category.toLowerCase() === activeCategory.toLowerCase();

    return matchesSearch && matchesCat;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-20">
      {/* Title */}
      <div className="space-y-1">
        <div className="flex items-center space-x-2">
          <span className="w-1.5 h-6 bg-[#00A896] rounded-full"></span>
          <h1 className="text-2xl sm:text-3xl font-black text-[#0F172A] tracking-tight">
            Verified Shops in Rwanda
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-gray-500">
          Musanze & Kigali local verified merchants and supermarkets
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-3xl border border-gray-100 shadow-xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-end">
          {/* Search Input */}
          <div className="md:col-span-6 space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Search shops or products
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search by shop name, grocery, tech, clothes..."
                className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-xs sm:text-sm focus:outline-none focus:border-[#00A896] focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Min price */}
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Min price (RWF)
            </label>
            <input
              type="number"
              value={minPrice}
              onChange={(e) => setMinPrice(e.target.value)}
              placeholder="0"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-xs sm:text-sm focus:outline-none focus:border-[#00A896] focus:bg-white transition-colors"
            />
          </div>

          {/* Max price */}
          <div className="md:col-span-3 space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Max price (RWF)
            </label>
            <input
              type="number"
              value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="500000"
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-full text-xs sm:text-sm focus:outline-none focus:border-[#00A896] focus:bg-white transition-colors"
            />
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar pt-1">
          {categories.map((cat) => {
            const isSelected = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer shrink-0 ${
                  isSelected
                    ? 'bg-[#00A896] text-white shadow-xs'
                    : 'bg-white border border-gray-200 text-gray-700 hover:border-[#00A896]/40 hover:text-[#00A896]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Count Indicator */}
      <div className="flex items-center justify-between text-xs text-gray-500 font-medium px-1">
        <span>{filteredShops.length} shops found</span>
        {activeCategory !== 'All' && (
          <button 
            onClick={() => setActiveCategory('All')} 
            className="text-[#00A896] font-bold hover:underline cursor-pointer"
          >
            Clear category filter
          </button>
        )}
      </div>

      {/* Shops Grid with Real Photos & Verified Badges or Empty State */}
      {filteredShops.length === 0 ? (
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-gray-100 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-3xl bg-teal-50 text-[#00A896] flex items-center justify-center">
            <Store className="w-7 h-7" />
          </div>
          <h3 className="text-base sm:text-lg font-bold text-gray-900">No shops found</h3>
          <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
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
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#03523B]"
              >
                Clear search and filters
              </button>
            ) : (
              <>
                <button
                  onClick={() => setCurrentPage('home')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#03523B]"
                >
                  Back to marketplace
                </button>
                <button
                  onClick={openShopApplicationModal}
                  className="inline-flex items-center space-x-1.5 rounded-xl border border-emerald-800/15 bg-white px-4 py-2.5 text-xs font-bold text-[#056B4E] transition-colors hover:bg-emerald-50"
                >
                  <Store className="w-4 h-4" />
                  <span>Register Your Shop</span>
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
              className="bg-white rounded-3xl overflow-hidden border border-gray-100 shadow-xs hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between"
            >
              <div>
                {/* Storefront Image */}
                <div className="h-44 w-full overflow-hidden relative">
                  <ShopImage
                    src={shop.image}
                    name={shop.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent"></div>

                  {shop.isVerified && (
                    <div className="absolute top-3 left-3 bg-white/95 backdrop-blur-md text-[#00A896] px-2.5 py-0.5 rounded-full text-xs font-bold flex items-center space-x-1 shadow-sm">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00A896]" />
                      <span>Verified</span>
                    </div>
                  )}

                  {shop.promoBadge && (
                    <span className="absolute bottom-3 left-3 bg-[#00A896] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
                      {shop.promoBadge}
                    </span>
                  )}
                </div>

                {/* Title & Info */}
                <div className="p-4 space-y-1">
                  <div className="flex items-start justify-between gap-1">
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-[#00A896] transition-colors leading-tight">
                      {shop.name}
                    </h3>
                    <div className="flex items-center space-x-1 bg-[#FFF9E6] px-2 py-0.5 rounded-md text-xs font-bold text-amber-700 shrink-0">
                      <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                      <span>{shop.rating}</span>
                    </div>
                  </div>

                  <div className="flex items-center space-x-1 text-xs text-gray-500 pt-0.5">
                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{shop.location}</span>
                  </div>

                  <p className="text-xs text-gray-500">
                    {shop.category} · {shop.reviewsCount} reviews · {shop.productsCount} products
                  </p>
                </div>
              </div>

              {/* Visit Shop Button */}
              <div className="px-4 pb-4">
                <button className="w-full bg-[#00A896] group-hover:bg-[#008B7A] text-white font-bold py-2.5 px-4 rounded-full text-xs transition-colors flex items-center justify-center space-x-1.5 shadow-xs">
                  <span>Visit Shop</span>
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
