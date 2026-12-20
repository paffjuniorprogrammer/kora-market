import React, { useState, useEffect } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { colorSwatch } from '../lib/product';
import { X, Trash2, Plus, Minus, ShoppingBag, ArrowRight, Bike, ShieldCheck, MapPin, Navigation } from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    currentUser,
    isCartOpen,
    setIsCartOpen,
    cart,
    updateQuantity,
    removeFromCart,
    clearCart,
    cartSubtotal,
    cartDeliveryFee,
    cartGrandTotal,
    checkoutCart,
    openLoginModal,
    showToast,
    shops,
    setCurrentPage,
    visitorCoordinates
  } = useMarketplace();

  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryNotes, setDeliveryNotes] = useState('');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');

  const detectDeliveryLocation = () => {
    if (!navigator.geolocation) {
      setLocationError('Location is not supported by this browser. Open checkout on a phone with GPS.');
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setGpsCoords({ lat: coords.latitude, lng: coords.longitude });
        setLocating(false);
      },
      (error) => {
        setLocating(false);
        setLocationError(error.code === error.PERMISSION_DENIED
        ? 'Location access is off. You can enter the delivery address below and place the order without GPS.'
          : error.code === error.POSITION_UNAVAILABLE
            ? 'We could not get a GPS fix. Enter the delivery address below, or retry GPS.'
            : 'GPS took too long. Enter the delivery address below, or retry GPS.');
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    if (currentUser) {
      if (!customerName) setCustomerName(currentUser.name || '');
      if (!customerPhone) setCustomerPhone(currentUser.phone || '');
    }
  }, [currentUser]);

  useEffect(() => {
    if (visitorCoordinates) {
      setGpsCoords({ lat: visitorCoordinates.latitude, lng: visitorCoordinates.longitude });
    }
  }, [visitorCoordinates]);

  if (!isCartOpen) return null;

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) {
      openLoginModal();
      showToast('Please sign in or create an account to place an order.', 'info');
      return;
    }
    if (!customerPhone.trim()) {
      setLocationError('Add a phone number to your profile so the rider can contact you.');
      return;
    }
    await checkoutCart(customerName, customerPhone, deliveryAddress, deliveryNotes, gpsCoords || undefined);
    setIsCheckingOut(false);
  };

  const handleProceedToCheckout = () => {
    if (!currentUser) {
      setIsCheckingOut(false);
      openLoginModal();
      showToast('Sign in or create and verify a customer account before checkout.', 'info');
      return;
    }
    setIsCheckingOut(true);
    // Start GPS from the user's checkout action but keep the form usable
    // while the browser waits for permission or a location fix.
    if (!gpsCoords) detectDeliveryLocation();
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div 
        className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between bg-[#F8FAF9]">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#056B4E] text-white flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[#13221C]">
                {isCheckingOut ? 'Checkout & Delivery' : 'Your Cart'}
              </h2>
              <p className="text-xs text-gray-500">
                {cart.length} {cart.length === 1 ? 'shop item' : 'shop items'} selected
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              setIsCartOpen(false);
              setIsCheckingOut(false);
            }}
            className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <div className="w-16 h-16 mx-auto mb-3 rounded-full bg-[#EAF8F2] flex items-center justify-center text-[#056B4E]">
                <ShoppingBag className="w-8 h-8 opacity-60" />
              </div>
              <h3 className="text-sm font-bold text-gray-800">Your cart is empty</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-xs mx-auto">
                Explore local shops to find products, then add your picks here to continue.
              </p>
              <button
                type="button"
                onClick={() => {
                  setIsCartOpen(false);
                  setCurrentPage('shops');
                }}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#056B4E] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#03523B]"
              >
                Browse shops <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : !isCheckingOut ? (
            /* Cart Item List */
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs text-gray-500 pb-1">
                <span>Items from <strong>{cart[0]?.product.shopName}</strong></span>
                <button
                  onClick={clearCart}
                  className="text-red-500 hover:text-red-700 cursor-pointer flex items-center space-x-1"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              </div>

              {cart.map((item) => (
                <div 
                  key={item.cartKey || item.product.id}
                  className="flex items-center justify-between p-3 rounded-2xl border border-gray-100 bg-white hover:border-[#056B4E]/30 transition-all shadow-xs"
                >
                  <div className="flex items-center space-x-3">
                    <div className="w-12 h-12 rounded-xl bg-gray-50 border border-gray-100 flex items-center justify-center p-1 shrink-0">
                      <img 
                        src={item.selectedImage || item.product.image || undefined}
                        alt={item.product.name} 
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-semibold text-gray-900 leading-tight">
                        {item.product.name}
                      </h4>
                      {item.selectedAttributes && <div className="mt-1 flex flex-wrap gap-1">{Object.entries(item.selectedAttributes).map(([name, value]) => <span key={name} className="inline-flex items-center gap-1 rounded-md bg-gray-100 px-1.5 py-0.5 text-[9px] font-medium text-gray-600"><span>{name}</span>{colorSwatch(name, value) && <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full border border-black/15" style={{ backgroundColor: colorSwatch(name, value) || undefined }} />}<strong className="text-gray-800">{value}</strong></span>)}</div>}
                      {!item.selectedAttributes && (item.selectedSize || item.selectedColor) && <p className="text-[10px] text-gray-500">{[item.selectedSize && `Size ${item.selectedSize}`, item.selectedColor && `Color ${item.selectedColor}`].filter(Boolean).join(' · ')}</p>}
                      <p className="text-xs text-[#056B4E] font-bold mt-0.5">
                        {item.price.toLocaleString()} RWF each · {(item.price * item.quantity).toLocaleString()} RWF
                      </p>
                    </div>
                  </div>

                  {/* Quantity adjustment */}
                  <div className="flex items-center space-x-2">
                    <div className="flex items-center bg-gray-100 rounded-lg p-0.5">
                      <button
                        onClick={() => updateQuantity(item.cartKey || item.product.id, item.quantity - 1)}
                        className="w-6 h-6 flex items-center justify-center rounded-md text-gray-600 hover:bg-white transition-colors cursor-pointer"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-7 text-center text-xs font-bold text-gray-800">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.cartKey || item.product.id, item.quantity + 1)}
                        className="w-6 h-6 flex items-center justify-center rounded-md text-gray-600 hover:bg-white transition-colors cursor-pointer"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.cartKey || item.product.id)}
                      className="p-1.5 text-gray-400 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}

              {/* Motorcycle Delivery Info Box */}
              <div className="mt-4 p-3.5 rounded-2xl bg-[#EAF8F2] border border-[#056B4E]/20 text-xs text-[#056B4E] space-y-1">
                <div className="flex items-center space-x-2 font-semibold">
                  <Bike className="w-4 h-4 shrink-0" />
                  <span>Motorcycle Express Delivery</span>
                </div>
                <p className="text-gray-600 text-[11px] pl-6">
                  Your order is sent from the shop to your delivery address. Follow updates from the Orders page.
                </p>
              </div>
            </div>
          ) : (
            /* Checkout Form */
            <form onSubmit={handleConfirmOrder} id="checkout-form" className="space-y-3.5">
              <div className="bg-[#EAF8F2] p-3.5 rounded-2xl border border-[#056B4E]/30 text-xs space-y-1.5">
                <div className="flex items-center justify-between font-bold text-[#03523B]">
                  <span className="flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#056B4E]" />
                    <span>Pay Directly via MTN MoMo:</span>
                  </span>
                  <span className="text-[10px] bg-white px-2 py-0.5 rounded-full border border-[#056B4E]/20 font-extrabold text-[#056B4E]">
                    MoMo PAY CODE
                  </span>
                </div>
                <p className="text-gray-800 text-xs font-semibold">
                  Dial: <code className="bg-white px-2 py-0.5 rounded-md font-mono text-[#056B4E] border border-[#056B4E]/30">{shops.find(s => s.id === cart[0]?.product.shopId)?.momoCode ? `*182*8*1*${shops.find(s => s.id === cart[0]?.product.shopId)?.momoCode}#` : 'Merchant payment details unavailable'}</code>
                </p>
                <p className="text-gray-500 text-[11px]">
                  Name: <strong>{shops.find(s => s.id === cart[0]?.product.shopId)?.momoName || 'Merchant account not provided'}</strong> · Total: <strong>{cartGrandTotal.toLocaleString()} RWF</strong>
                </p>
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-3 text-xs">
                <p className="font-bold text-gray-800">Using your account details</p>
                <p className="mt-1 text-gray-600">{currentUser?.name || customerName}</p>
                {currentUser?.phone ? (
                  <p className="mt-0.5 text-gray-600">{currentUser.phone}</p>
                ) : (
                  <label className="mt-2 block font-semibold text-gray-700">
                    Phone number for rider contact
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(event) => setCustomerPhone(event.target.value)}
                      placeholder="+250 78..."
                      className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs focus:border-[#056B4E] focus:outline-none"
                    />
                  </label>
                )}
                <p className="mt-1 text-[10px] text-gray-500">To change these details, update your profile.</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1 flex items-center space-x-1.5">
                  <MapPin className="w-3.5 h-3.5 text-gray-400" />
                  <span>Delivery address or location note</span>
                </label>
                <button type="button" onClick={detectDeliveryLocation} disabled={locating} className="w-full mb-2 px-3.5 py-2.5 bg-[#EAF8F2] border border-[#056B4E]/20 rounded-xl text-xs font-semibold text-[#056B4E] flex items-center justify-center gap-2 disabled:opacity-60">
                  <Navigation className="w-3.5 h-3.5" />
                  {locating ? 'Getting GPS location...' : gpsCoords ? 'GPS location ready' : 'Use my current GPS location'}
                </button>
                {locationError ? <p role="alert" className="text-[11px] text-red-600 mb-2">{locationError}</p> : null}
                {!gpsCoords && !locationError && <p className="mb-2 text-[11px] text-gray-500">GPS helps the rider find you. You can continue with the address even if location is unavailable.</p>}
                <input
                  type="text"
                  required
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder="Street, building, neighborhood, district"
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Delivery Landmark / Note for Rider
                </label>
                <textarea
                  rows={2}
                  value={deliveryNotes}
                  onChange={(e) => setDeliveryNotes(e.target.value)}
                  placeholder="e.g. Near the main road, yellow gate"
                  className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#056B4E] focus:bg-white"
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer Summary & Actions */}
        {cart.length > 0 && (
          <div className="p-4 sm:p-5 border-t border-gray-100 bg-[#F8FAF9] space-y-3">
            <div className="space-y-1.5 text-xs">
              <div className="flex justify-between text-gray-600">
                <span>Products:</span>
                <span className="font-semibold text-gray-800">{cartSubtotal.toLocaleString()} RWF</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Delivery fee (Motorcycle):</span>
                <span className="font-semibold text-gray-800">{cartDeliveryFee.toLocaleString()} RWF</span>
              </div>
              <div className="border-t border-gray-200 pt-1.5 flex justify-between text-sm font-bold text-[#0F172A]">
                <span>Total to pay:</span>
                <span className="text-[#056B4E]">{cartGrandTotal.toLocaleString()} RWF</span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-emerald-900/10 bg-white px-3 py-2.5 text-xs">
              <span className="flex items-center gap-2 text-gray-600"><ShieldCheck className="h-4 w-4 text-[#056B4E]" />Payment method</span>
              <span className="font-bold text-gray-800">MTN Mobile Money</span>
            </div>
            <p className="-mt-1 text-[10px] leading-4 text-gray-500">Pay the shop using its MTN MoMo Pay code at checkout.</p>

            {!isCheckingOut ? (
              <button
                onClick={handleProceedToCheckout}
                className="w-full bg-[#056B4E] hover:bg-[#03523B] text-white font-bold py-3.5 px-4 rounded-full text-sm transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer active:scale-98"
              >
                <span>{currentUser ? 'Proceed to Checkout' : 'Sign in to place your order'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={() => setIsCheckingOut(false)}
                  className="w-1/3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-bold py-3 rounded-full text-xs transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  className="w-2/3 bg-[#056B4E] hover:bg-[#03523B] text-white font-bold py-3 px-4 rounded-full text-xs transition-all shadow-md hover:shadow-lg flex items-center justify-center space-x-2 cursor-pointer active:scale-98"
                >
                  <span>Place Order</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
