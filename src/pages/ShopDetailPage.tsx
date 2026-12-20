import React, { useEffect, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { ShopImage } from '../components/ShopImage';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { ProductFavoriteButton } from '../components/ProductFavoriteButton';
import { colorSwatch, productAvailableStock, productColorOptions, productPriceLabel } from '../lib/product';
import type { Product } from '../types';
import { 
  Star, 
  MapPin, 
  Clock, 
  Search, 
  ChevronLeft, 
  CheckCircle2, 
  ShoppingCart,
  Filter
} from 'lucide-react';

export const ShopDetailPage: React.FC = () => {
  const { 
    selectedShopId, 
    shops, 
    products, 
    addToCart, 
    setCurrentPage,
    showToast,
    rateShop,
    recordShopView,
    setIsCartOpen
  } = useMarketplace();

  const [searchProduct, setSearchProduct] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [userRating, setUserRating] = useState(0);
  const [showMobileFilter, setShowMobileFilter] = useState(false);
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);

  const publicShops = shops.filter((entry) => entry.status === 'Active' && entry.isVerified);
  const shop = publicShops.find((entry) => entry.id === selectedShopId) || publicShops[0];

  useEffect(() => {
    if (shop) recordShopView(shop.id);
  }, [shop?.id]);

  if (!shop) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 text-[#056B4E] flex items-center justify-center">
          <MapPin className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-gray-900">No shop selected or found</h2>
        <p className="text-sm text-gray-500 max-w-sm mx-auto">
          The requested shop is not available yet. Please select a shop from the directory.
        </p>
        <button
          onClick={() => setCurrentPage('shops')}
          className="inline-flex items-center px-5 py-2.5 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
        >
          Explore Verified Shops
        </button>
      </div>
    );
  }

  const shopProducts = products.filter((p) => p.shopId === shop.id && p.status === 'Enabled');

  const categories = ['All', 'Vegetables', 'Fruits', 'Grains', 'Pantry', 'Electronics', 'Fashion', 'Home'];

  const filteredProducts = shopProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchProduct.toLowerCase()) ||
                          product.category.toLowerCase().includes(searchProduct.toLowerCase());
    const matchesCat = selectedCategory === 'All' || product.category.toLowerCase() === selectedCategory.toLowerCase();
    const variantPrices = (product.variants || []).filter((variant) => variant.isAvailable).map((variant) => variant.price);
    const lowestPrice = variantPrices.length ? Math.min(...variantPrices) : product.price;
    const highestPrice = variantPrices.length ? Math.max(...variantPrices) : product.price;
    const matchesMin = minPrice ? highestPrice >= Number(minPrice) : true;
    const matchesMax = maxPrice ? lowestPrice <= Number(maxPrice) : true;

    return matchesSearch && matchesCat && matchesMin && matchesMax;
  });

  const handleStarRating = async (star: number) => {
    try {
      await rateShop(shop.id, star);
      setUserRating(star);
    } catch (error) {
      showToast(error instanceof Error ? `Could not save rating: ${error.message}` : 'Could not save your rating.', 'error');
    }
  };

  return (
    <div className="market-page space-y-5 sm:space-y-6 pb-24">
      {/* Back button */}
      <div>
        <button
          onClick={() => setCurrentPage('shops')}
          className="inline-flex items-center space-x-1.5 text-xs font-semibold text-slate-500 hover:text-[#056B4E] transition-colors cursor-pointer py-1"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Back to All Shops</span>
        </button>
      </div>

      {/* Shop Header Banner with Uploaded Banner Image */}
      <div className="relative overflow-hidden rounded-[1.75rem] border border-[#0A2E23] bg-[#0A2E23] text-white shadow-lg shadow-emerald-950/10">
        {shop.bannerImage && (
          <img
            src={shop.bannerImage}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div
          className={`absolute inset-0 ${
            shop.bannerImage
              ? 'bg-gradient-to-r from-[#0A2E23]/90 via-[#0A2E23]/70 to-[#0A2E23]/45'
              : 'bg-gradient-to-r from-[#0A2E23] to-[#056B4E]'
          }`}
        />

        <div className="relative z-10 flex flex-col justify-between gap-5 p-5 sm:p-8 md:flex-row md:items-center md:gap-8">
          <div className="flex items-center gap-4 sm:gap-5">
            {/* Store Image / Logo */}
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/25 bg-white shadow-md sm:h-20 sm:w-20">
              <ShopImage src={shop.image} name={shop.name} className="h-full w-full object-cover" compact />
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
                  {shop.name}
                </h1>
                {shop.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-[#056B4E]">
                    <CheckCircle2 className="h-3 w-3 text-[#056B4E]" />
                    <span>Verified</span>
                  </span>
                )}
                <span className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                  (shop.isOpen ?? true)
                    ? 'border-emerald-300/40 bg-emerald-500/20 text-emerald-100'
                    : 'border-rose-300/40 bg-rose-500/20 text-rose-100'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${(shop.isOpen ?? true) ? 'bg-emerald-300' : 'bg-rose-300'}`} />
                  {(shop.isOpen ?? true) ? 'Open now' : 'Closed'}
                </span>
              </div>

              <p className="text-xs font-medium text-emerald-50/90 sm:text-sm">
                {shop.tagline || 'Quality local products with fast delivery'}
              </p>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-emerald-100/90">
                <span className="flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-emerald-200" />
                  <span>{shop.location}</span>
                </span>
                <span className="text-white/40">·</span>
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-emerald-200" />
                  <span>{shop.openHours}</span>
                </span>
                <span className="text-white/40">·</span>
                <span className="flex items-center gap-1">
                  <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-300" />
                  <span className="font-bold text-white">{shop.rating}</span>
                  <span>({shop.reviewsCount} reviews)</span>
                </span>
                <span className="text-white/40">·</span>
                <span>{shop.viewCount || 0} views</span>
              </div>
            </div>
          </div>

          {/* Rating widget */}
          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-3 sm:p-4 border border-white/20 text-center md:text-right shrink-0">
            <div className="text-xs font-bold text-white mb-1">
              Rate this shop
            </div>
            <div className="flex items-center justify-center md:justify-end space-x-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => handleStarRating(star)}
                  className="p-1 hover:scale-125 transition-transform cursor-pointer"
                >
                  <Star 
                    className={`w-4 h-4 sm:w-5 sm:h-5 ${
                      star <= (userRating || Math.floor(shop.rating))
                        ? 'text-amber-300 fill-amber-300' 
                        : 'text-white/40'
                    }`} 
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Filter Toggle */}
      <div className="lg:hidden flex items-center justify-between bg-white p-3 rounded-2xl border border-gray-100 shadow-xs">
        <button
          onClick={() => setShowMobileFilter(!showMobileFilter)}
          className="flex items-center space-x-2 text-xs font-bold text-gray-800 cursor-pointer"
        >
          <Filter className="w-4 h-4 text-[#056B4E]" />
          <span>{showMobileFilter ? 'Hide Filters' : 'Show Filters & Search'}</span>
        </button>
        <span className="text-xs text-gray-500 font-medium">
          {filteredProducts.length} items
        </span>
      </div>

      {/* Main Layout: Filters + Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
        
        {/* Left Filters Panel (collapsible on mobile, always visible on desktop) */}
        <div className={`market-card lg:col-span-3 p-4 sm:p-5 space-y-4 ${
          showMobileFilter ? 'block' : 'hidden lg:block'
        }`}>
          <div className="flex items-center justify-between pb-1 border-b border-gray-50">
            <h3 className="text-sm font-bold text-gray-900">Filter Products</h3>
            <span className="text-xs text-gray-400">{filteredProducts.length} items</span>
          </div>

          {/* Search products in this shop */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Search store
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchProduct}
                onChange={(e) => setSearchProduct(e.target.value)}
                placeholder="E.g. tomatoes, rice..."
                className="w-full pl-8 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-full text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white transition-colors"
              />
            </div>
          </div>

          {/* Price range */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold text-gray-700">
              Price (RWF)
            </label>
            <div className="flex items-center space-x-2">
              <input
                type="number"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                placeholder="Min"
                className="w-1/2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-full text-xs focus:outline-none focus:border-[#056B4E]"
              />
              <span className="text-gray-300">-</span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                placeholder="Max"
                className="w-1/2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-full text-xs focus:outline-none focus:border-[#056B4E]"
              />
            </div>
          </div>

          {/* Categories */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-gray-700">
              Category
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#056B4E] text-white shadow-xs'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Products Grid with Real Photos (2-Columns on Mobile, 3 on Desktop) */}
        <div className="lg:col-span-9 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="market-section-title">
              Store Products ({filteredProducts.length})
            </h2>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-xs sm:p-10">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-[#056B4E]">
                <ShoppingCart className="h-6 w-6" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-gray-900">
                {shopProducts.length === 0 ? 'This shop has no products listed yet' : 'No products match these filters'}
              </h3>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-gray-500">
                {shopProducts.length === 0
                  ? 'Check back later, or browse other verified shops in the marketplace.'
                  : 'Try another search or clear your filters to see the products in this shop.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  if (shopProducts.length === 0) {
                    setCurrentPage('shops');
                    return;
                  }
                  setSearchProduct('');
                  setSelectedCategory('All');
                  setMinPrice('');
                  setMaxPrice('');
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#03523B]"
              >
                {shopProducts.length === 0 ? 'Browse verified shops' : 'Clear product filters'}
              </button>
            </div>
          ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
            {filteredProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white rounded-2xl sm:rounded-2xl p-2.5 sm:p-3.5 border border-gray-100 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  {/* Photo Container */}
                  <div className="relative w-full aspect-square rounded-xl sm:rounded-2xl overflow-hidden bg-white flex items-center justify-center p-1.5 sm:p-3 mb-2 sm:mb-3">
                    <ProductFavoriteButton productId={product.id} />
                    <button type="button" onClick={() => setDetailsProduct(product)} className="h-full w-full cursor-zoom-in" aria-label={`View ${product.name} details`}>
                      <img src={product.image || undefined} alt={product.name} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" />
                    </button>
                    {product.discount && (
                      <span className="absolute top-2 left-2 bg-[#EF4444] text-white text-[9px] sm:text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-xs">
                        {product.discount}
                      </span>
                    )}
                  </div>

                  {/* Product Details */}
                  <div className="space-y-0.5 sm:space-y-1">
                    <button type="button" onClick={() => setDetailsProduct(product)} className="text-left text-xs sm:text-sm font-bold text-gray-900 hover:text-[#056B4E] transition-colors leading-tight line-clamp-2 min-h-8 sm:min-h-10">{product.name}</button>
                    <p className="text-[10px] sm:text-xs text-gray-400">{product.category} · {product.unit || '1 unit'}</p>
                    <p className="text-[10px] font-medium text-gray-500">{productAvailableStock(product)} available</p>
                    
                    {!!productColorOptions(product).length && <div className="flex items-center gap-1 pt-1" aria-label={`Available colors: ${productColorOptions(product).join(', ')}`}>
                      {productColorOptions(product).slice(0, 5).map((color) => <span key={color} title={color} className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-1.5 py-0.5 text-[9px] font-medium text-gray-600"><span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-black/15" style={{ backgroundColor: colorSwatch('Color', color) || '#e5e7eb' }} />{color}</span>)}
                    </div>}
                    <div className="text-xs sm:text-base font-extrabold text-[#056B4E] pt-0.5">
                      {productPriceLabel(product)}
                    </div>
                  </div>
                </div>

                {/* Add to Cart Button */}
                <div className="pt-2 sm:pt-3">
                  <button
                    onClick={() => setDetailsProduct(product)}
                    className="w-full bg-[#056B4E] hover:bg-[#03523B] text-white font-bold py-1.5 sm:py-2 px-2.5 rounded-xl sm:rounded-full text-[11px] sm:text-xs transition-all shadow-xs flex items-center justify-center space-x-1 cursor-pointer active:scale-95"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>View & Choose Options</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>

      </div>
      {detailsProduct && <ProductDetailsModal product={detailsProduct} onClose={() => setDetailsProduct(null)} onAdd={(product, quantity, options) => addToCart(product, quantity, options)} onBuyNow={(product, quantity, options) => { addToCart(product, quantity, options); setIsCartOpen(true); }} />}
    </div>
  );
};
