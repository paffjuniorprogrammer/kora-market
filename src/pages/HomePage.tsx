import React, { useEffect, useState } from 'react';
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
  Headphones,
  MapPin,
  Bell,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { ProductFavoriteButton } from '../components/ProductFavoriteButton';
import { colorSwatch, productAvailableStock, productColorOptions, productPriceLabel } from '../lib/product';
import type { Product } from '../types';
import { shopDistanceKm, sortShopsByDistance } from '../lib/geo';

export const HomePage: React.FC = () => {
  const [detailsProduct, setDetailsProduct] = useState<Product | null>(null);
  const [activeAdIndex, setActiveAdIndex] = useState(0);
  const { 
    setCurrentPage, 
    navigateToShop, 
    shops, 
    marketplaceAds,
    recordMarketplaceAdClick,
    products, 
    addToCart, 
    setActiveCategory,
    openShopApplicationModal,
    openRiderApplicationModal,
    currentUser,
    visitorCoordinates,
    nearbyShopOrder,
    visitorLocationStatus,
    requestVisitorLocation,
    enableOfferNotifications,
    setIsCartOpen,
    deliveryRules,
    backendStatus
  } = useMarketplace();

  const publicShops = sortShopsByDistance(shops.filter((shop) => shop.status === 'Active' && shop.isVerified), visitorCoordinates, nearbyShopOrder);
  const publicShopIds = new Set(publicShops.map((shop) => shop.id));
  const popularProducts = products
    .filter((product) => product.status === 'Enabled' && publicShopIds.has(product.shopId))
    .slice(0, 4);
  const activeAds = marketplaceAds.filter((ad) => ad.active);

  useEffect(() => {
    if (activeAds.length < 2) return;
    const timer = window.setInterval(() => setActiveAdIndex((index) => (index + 1) % activeAds.length), 5500);
    return () => window.clearInterval(timer);
  }, [activeAds.length]);

  useEffect(() => {
    setActiveAdIndex((index) => Math.min(index, Math.max(0, activeAds.length - 1)));
  }, [activeAds.length]);

  // Categories matching image
  const categoriesList = [
    { id: 'Groceries', label: 'Groceries', icon: ShoppingBag },
    { id: 'Electronics', label: 'Electronics', icon: Laptop },
    { id: 'Fashion', label: 'Fashion', icon: Shirt },
    { id: 'Home', label: 'Home', icon: Home },
    { id: 'Beauty', label: 'Beauty', icon: Sparkles },
    { id: 'Drinks', label: 'Drinks', icon: CupSoda },
  ];

  return (
    <div className="space-y-8 sm:space-y-10 pb-20 sm:pb-16">
      
      {/* Hero Banner Section */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6">
        <div className="relative overflow-hidden rounded-[1.75rem] border border-[#0A2E23] bg-[#0A2E23] text-white shadow-[0_24px_70px_-40px_rgba(10,46,35,0.75)]">
          <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-emerald-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-40 left-1/4 h-72 w-72 rounded-full bg-[#056B4E]/35 blur-3xl" />
          <div className="relative grid grid-cols-1 items-center gap-6 p-5 sm:p-8 md:grid-cols-12 lg:gap-10 lg:p-10">
            
            {/* Left Content */}
            <div className="space-y-4 md:col-span-7">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[11px] font-bold text-emerald-100 backdrop-blur-sm">
                <MapPin className="h-3.5 w-3.5 text-emerald-300" />
                <span>Local shops across Rwanda</span>
              </div>

              <h1 className="max-w-2xl text-3xl font-extrabold leading-[1.08] tracking-tight text-white sm:text-4xl lg:text-[3.15rem]">
                Everything you need, <span className="text-emerald-300">delivered from shops near you.</span>
              </h1>

              <p className="max-w-lg text-sm leading-relaxed text-emerald-50/75 sm:text-base">
                Browse verified local stores, pay securely with MoMo, and get fast doorstep delivery by a local rider.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('All');
                    setCurrentPage('shops');
                  }}
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-[#0A2E23] shadow-lg transition hover:-translate-y-0.5 hover:bg-emerald-50 cursor-pointer"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>Shop now</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={requestVisitorLocation}
                  disabled={visitorLocationStatus === 'loading'}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-sm font-semibold text-white transition hover:border-white/40 hover:bg-white/15 disabled:opacity-60 cursor-pointer"
                >
                  <MapPin className="h-4 w-4 text-emerald-300" />
                  <span>
                    {visitorCoordinates
                      ? 'Nearby shops on'
                      : visitorLocationStatus === 'loading'
                        ? 'Finding nearby…'
                        : 'Find nearby shops'}
                  </span>
                </button>
              </div>
            </div>

            {/* Right Hero Image */}
            <div className="relative flex justify-center md:col-span-5">
              <div className="relative h-56 w-full overflow-hidden rounded-2xl border border-white/20 bg-slate-100 shadow-2xl sm:h-64 lg:h-72">
                <img
                  src="https://images.unsplash.com/photo-1558981403-c5f9899a28bc?auto=format&fit=crop&w=1000&q=80"
                alt="A local delivery motorbike ready to serve Kora Market customers"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                <div className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                  <Bike className="h-3.5 w-3.5 text-emerald-300" />
                  <span>Express local delivery</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      {activeAds.length > 0 && (() => {
        const ad = activeAds[activeAdIndex % activeAds.length];
        return (
        <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8" aria-label="Featured promotions">
          <div className="group relative min-h-48 overflow-hidden rounded-3xl border border-emerald-900/10 bg-emerald-950 shadow-lg sm:min-h-60">
            <button type="button" onClick={async () => {
              await recordMarketplaceAdClick(ad.id);
              if (ad.targetType === 'category') {
                setActiveCategory(ad.targetValue || 'All');
                setCurrentPage('shops');
              } else if (ad.targetType === 'shop') {
                const targetShop = shops.find((shop) => shop.id === ad.targetValue || shop.name === ad.targetValue);
                if (targetShop) navigateToShop(targetShop.id);
              } else {
                try {
                  const target = new URL(ad.targetValue);
                  if (target.protocol === 'https:') window.open(target.href, '_blank', 'noopener,noreferrer');
                } catch { /* Ignore invalid campaign links. */ }
              }
            }} className="absolute inset-0 h-full w-full cursor-pointer text-left">
              <img src={ad.imageUrl} alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
              <span className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/55 to-transparent" />
              <span className="relative flex min-h-48 max-w-xl flex-col justify-center gap-2 p-6 text-white sm:min-h-60 sm:p-10">
                <span className="w-fit rounded-full bg-white/15 px-3 py-1 text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-200 backdrop-blur-sm">{ad.badge}</span>
                <span className="text-2xl font-extrabold leading-tight sm:text-3xl">{ad.title}</span>
                <span className="max-w-md text-sm text-white/85 sm:text-base">{ad.subtitle}</span>
                <span className="mt-1 inline-flex items-center gap-2 text-sm font-bold text-white">Explore offer <ArrowRight className="h-4 w-4" /></span>
              </span>
            </button>
            {activeAds.length > 1 && <>
              <button type="button" aria-label="Previous promotion" onClick={() => setActiveAdIndex((activeAdIndex - 1 + activeAds.length) % activeAds.length)} className="absolute left-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white"><ChevronLeft className="h-5 w-5" /></button>
              <button type="button" aria-label="Next promotion" onClick={() => setActiveAdIndex((activeAdIndex + 1) % activeAds.length)} className="absolute right-3 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-slate-800 shadow-md transition hover:bg-white"><ChevronRight className="h-5 w-5" /></button>
              <div className="absolute bottom-4 right-5 z-10 flex gap-2">
                {activeAds.map((item, index) => <button key={item.id} type="button" aria-label={`Show promotion ${index + 1}`} onClick={() => setActiveAdIndex(index)} className={`h-2 rounded-full transition-all ${index === activeAdIndex ? 'w-7 bg-white' : 'w-2 bg-white/55 hover:bg-white/80'}`} />)}
              </div>
            </>}
          </div>
        </section>
        );
      })()}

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
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#056B4E] transition-transform group-hover:scale-105 sm:h-8 sm:w-8">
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
              className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#056B4E] text-xs font-semibold transition-colors cursor-pointer shrink-0 ml-auto whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* "Popular near you" Section (2-Column Grid on Mobile for Great UX) */}
      <section id="popular-section" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="market-section-title">
            Fresh from local shops
          </h2>
          <button
            onClick={() => setCurrentPage('shops')}
            className="text-xs sm:text-sm font-semibold text-[#056B4E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>See all products</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Products Grid or Empty State */}
        {popularProducts.length === 0 ? (
          backendStatus === 'connecting' ? (
            <div role="status" className="market-card flex min-h-36 items-center justify-center gap-3 p-6 text-sm font-medium text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-100 border-t-[#056B4E]" />
              Loading popular products…
            </div>
          ) : <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 text-center space-y-2.5">
            <div className="w-11 h-11 mx-auto rounded-xl bg-emerald-50 text-[#056B4E] flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">No products available yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Products will appear here as soon as verified shops add their items to Kora Market.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveCategory('All');
                setCurrentPage('shops');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#03523B] cursor-pointer"
            >
              Browse shops <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {popularProducts.map((product) => (
              <article
                key={product.id}
                className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-200 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between group"
              >
                <div>
                  {/* Product Photo Container */}
                  <div className="relative w-full aspect-square rounded-xl overflow-hidden bg-slate-50 flex items-center justify-center p-2 mb-3">
                    <ProductFavoriteButton productId={product.id} />
                    <button type="button" onClick={() => setDetailsProduct(product)} className="h-full w-full cursor-zoom-in" aria-label={`View ${product.name} details`}>
                      <img src={product.image || undefined} alt={product.name} className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105" loading="lazy" />
                    </button>
                    {product.discount && (
                      <span className="absolute top-2 left-2 bg-rose-600 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                        {product.discount}
                      </span>
                    )}
                    <span className="absolute bottom-2 right-2 text-[10px] font-medium text-slate-600 bg-white/95 border border-slate-200/80 px-1.5 py-0.5 rounded-md hidden sm:inline-block">
                      {product.category}
                    </span>
                  </div>

                  {/* Product Meta */}
                  <div className="space-y-1">
                    <div className="text-[11px] text-slate-400 truncate">{product.shopName}</div>
                    <button type="button" onClick={() => setDetailsProduct(product)} className="text-left text-xs sm:text-sm font-semibold text-slate-900 hover:text-[#056B4E] transition-colors leading-snug line-clamp-2 min-h-8 sm:min-h-10 cursor-pointer">{product.name}</button>

                    <div className="text-[11px] font-medium text-slate-500">{productAvailableStock(product) > 0 ? `${productAvailableStock(product)} in stock` : 'Out of stock'}</div>

                    {!!productColorOptions(product).length && <div className="flex items-center gap-1 pt-0.5 flex-wrap" aria-label={`Available colors: ${productColorOptions(product).join(', ')}`}>
                      {productColorOptions(product).slice(0, 4).map((color) => <span key={color} title={color} className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[9px] font-medium text-slate-600"><span aria-hidden="true" className="h-2 w-2 rounded-full border border-black/15" style={{ backgroundColor: colorSwatch('Color', color) || '#e5e7eb' }} />{color}</span>)}
                    </div>}
                    <div className="text-sm sm:text-base font-bold text-slate-900 pt-0.5">
                      {productPriceLabel(product)}
                    </div>
                  </div>
                </div>

                {/* View & Choose Button */}
                <div className="pt-3">
                  <button
                    onClick={() => setDetailsProduct(product)}
                    className="w-full bg-[#056B4E] hover:bg-[#03523B] text-white font-semibold py-2 px-3 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    <span>View &amp; choose</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* "Shop local" Section */}
      <section id="local-shops-section" className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between mb-3 sm:mb-4">
          <h2 className="market-section-title">
            {visitorCoordinates ? 'Shops near you' : 'Shop local'}
          </h2>
          <button
            onClick={() => setCurrentPage('shops')}
            className="text-xs sm:text-sm font-semibold text-[#056B4E] hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>Explore all shops</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Shops Grid or Empty State */}
        {publicShops.length === 0 ? (
          backendStatus === 'connecting' ? (
            <div role="status" className="market-card flex min-h-36 items-center justify-center gap-3 p-6 text-sm font-medium text-slate-500">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-100 border-t-[#056B4E]" />
              Loading verified local shops…
            </div>
          ) : <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 text-center space-y-3">
            <div className="w-11 h-11 mx-auto rounded-xl bg-emerald-50 text-[#056B4E] flex items-center justify-center">
              <Store className="w-5 h-5" />
            </div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900">No verified shops listed yet</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Are you a local merchant? Register your shop and sell to customers across Rwanda.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={openShopApplicationModal}
                className="inline-flex items-center gap-1.5 bg-[#056B4E] hover:bg-[#03523B] text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <Store className="w-3.5 h-3.5" />
                <span>Register your shop</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory('All');
                  setCurrentPage('shops');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 cursor-pointer"
              >
                Browse marketplace <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
            {publicShops.slice(0, 3).map((shop) => (
              <div
                key={shop.id}
                onClick={() => navigateToShop(shop.id)}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-xs hover:shadow-md transition-shadow cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  {/* Storefront Image */}
                  <div className="h-40 sm:h-44 w-full overflow-hidden relative bg-slate-100">
                    <ShopImage
                      src={shop.image}
                      name={shop.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/45 via-transparent to-transparent"></div>
                    
                    {shop.isVerified && (
                      <div className="absolute top-2.5 left-2.5 bg-white/95 backdrop-blur-md text-[#056B4E] px-2 py-0.5 rounded-md text-[11px] font-semibold flex items-center gap-1 shadow-xs">
                        <CheckCircle2 className="w-3 h-3 text-[#056B4E]" />
                        <span>Verified</span>
                      </div>
                    )}

                    <div className="absolute bottom-2.5 right-2.5 bg-slate-950/65 backdrop-blur-xs text-white text-[10px] px-2 py-0.5 rounded-md font-medium">
                      {shop.openHours}
                    </div>
                  </div>

                  {/* Shop Details */}
                  <div className="p-4 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#056B4E] transition-colors truncate">
                        {shop.name}
                      </h3>
                      <div className="flex items-center gap-1 text-xs shrink-0">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                        <span className="font-semibold text-slate-800">{shop.rating}</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-slate-500 truncate">{shop.tagline || shop.location}</p>
                    {visitorCoordinates && shopDistanceKm(shop, visitorCoordinates) !== null && <p className="text-[11px] font-semibold text-[#056B4E]">{shopDistanceKm(shop, visitorCoordinates)!.toFixed(1)} km away</p>}
                    {shop.promoBadge && <p className="text-[11px] text-[#056B4E] font-medium">{shop.promoBadge}</p>}
                  </div>
                </div>

                {/* Visit Shop Button */}
                <div className="px-4 pb-4">
                  <button
                    className="w-full bg-[#056B4E] group-hover:bg-[#03523B] text-white font-semibold py-2.5 px-3 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span>Visit shop</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Partner & Offer Alerts Strip */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <button
            type="button"
            onClick={openShopApplicationModal}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-[#056B4E]/40 hover:bg-emerald-50/40 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#056B4E]">
                <Store className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {currentUser?.shopApplicationStatus ? `Shop status: ${currentUser.shopApplicationStatus}` : 'Sell on Kora Market'}
                </div>
                <div className="text-xs text-slate-500">Reach local customers online</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={openRiderApplicationModal}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-[#056B4E]/40 hover:bg-emerald-50/40 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#056B4E]">
                <Bike className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">
                  {currentUser?.riderApplicationStatus ? `Rider status: ${currentUser.riderApplicationStatus}` : 'Deliver with Kora'}
                </div>
                <div className="text-xs text-slate-500">Earn on every completed trip</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>

          <button
            type="button"
            onClick={() => void enableOfferNotifications()}
            className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:border-[#056B4E]/40 hover:bg-emerald-50/40 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-orange-50 text-[#F06522]">
                <Bell className="h-5 w-5" />
              </div>
              <div>
                <div className="text-sm font-bold text-slate-900">Get offer alerts</div>
                <div className="text-xs text-slate-500">Deals from shops near you</div>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
          </button>
        </div>
      </section>

      {/* Feature Strip */}
      <section className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-[#056B4E]">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight text-slate-900">Verified shops</h4>
                <p className="text-[11px] text-slate-500">Across Rwanda</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-[#056B4E]">
                <ShieldCheck className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight text-slate-900">Direct MoMo pay</h4>
                <p className="text-[11px] text-slate-500">Simple checkout</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-[#056B4E]">
                <Bike className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight text-slate-900">Fast delivery</h4>
                <p className="text-[11px] text-slate-500">Local riders</p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-slate-200 bg-white text-[#056B4E]">
                <Headphones className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-bold leading-tight text-slate-900">Local support</h4>
                <p className="text-[11px] text-slate-500">Here to help</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 pt-2">
        <div className="rounded-t-2xl border-t border-slate-200 pt-8 pb-6 space-y-6">
          <div className="grid grid-cols-2 gap-6 sm:grid-cols-4 text-xs">
            <div className="col-span-2 sm:col-span-1 space-y-2">
              <div className="flex items-center gap-2">
                <div className="grid h-8 w-8 place-items-center rounded-lg bg-[#056B4E] text-white">
                  <ShoppingBag className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold tracking-tight text-slate-900">Kora Market</span>
              </div>
              <p className="max-w-xs leading-relaxed text-slate-500">
                Many local shops, one simple checkout, delivered by motorbike across Rwanda.
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Marketplace</h4>
              <ul className="space-y-1.5 text-slate-500">
                <li><button type="button" onClick={() => { setActiveCategory('All'); setCurrentPage('shops'); }} className="hover:text-[#056B4E] cursor-pointer">Browse shops</button></li>
                <li><button type="button" onClick={() => setCurrentPage('orders')} className="hover:text-[#056B4E] cursor-pointer">Track orders</button></li>
                <li><button type="button" onClick={() => setCurrentPage('help')} className="hover:text-[#056B4E] cursor-pointer">Help center</button></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Partners</h4>
              <ul className="space-y-1.5 text-slate-500">
                <li><button type="button" onClick={openShopApplicationModal} className="hover:text-[#056B4E] cursor-pointer">Register a shop</button></li>
                <li><button type="button" onClick={openRiderApplicationModal} className="hover:text-[#056B4E] cursor-pointer">Become a rider</button></li>
              </ul>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-slate-900">Support &amp; legal</h4>
              <ul className="space-y-1.5 text-slate-500">
                {deliveryRules.supportPhone && <li><a href={`tel:${deliveryRules.supportPhone}`} className="hover:text-[#056B4E]">{deliveryRules.supportPhone}</a></li>}
                {deliveryRules.supportEmail && <li><a href={`mailto:${deliveryRules.supportEmail}`} className="hover:text-[#056B4E]">{deliveryRules.supportEmail}</a></li>}
                {deliveryRules.termsUrl && <li><a href={deliveryRules.termsUrl} target="_blank" rel="noreferrer" className="hover:text-[#056B4E]">Terms &amp; conditions</a></li>}
                {deliveryRules.privacyUrl && <li><a href={deliveryRules.privacyUrl} target="_blank" rel="noreferrer" className="hover:text-[#056B4E]">Privacy policy</a></li>}
                {deliveryRules.refundPolicyUrl && <li><a href={deliveryRules.refundPolicyUrl} target="_blank" rel="noreferrer" className="hover:text-[#056B4E]">Refund policy</a></li>}
              </ul>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between gap-2 border-t border-slate-100 pt-4 text-[11px] text-slate-500 sm:flex-row">
            <p>© 2026 Kora Market Rwanda. All rights reserved.</p>
            <button type="button" onClick={() => setCurrentPage('help')} className="hover:text-slate-900 cursor-pointer">
              How Kora works
            </button>
          </div>
        </div>
      </footer>

      {detailsProduct && <ProductDetailsModal product={detailsProduct} onClose={() => setDetailsProduct(null)} onAdd={(product, quantity, options) => addToCart(product, quantity, options)} onBuyNow={(product, quantity, options) => { addToCart(product, quantity, options); setIsCartOpen(true); }} />}
    </div>
  );
};
