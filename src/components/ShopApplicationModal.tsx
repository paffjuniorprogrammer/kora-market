import React, { useEffect, useRef, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { ShopApplicationDocument, ShopDocumentType } from '../types';
import { LoaderCircle, Navigation, Search, X } from 'lucide-react';
import { loadGooglePlaces } from '../lib/googlePlaces';

const requiredDocuments: { type: ShopDocumentType; label: string }[] = [
  { type: 'rdb', label: 'Business registration (RDB)' },
  { type: 'tin', label: 'TIN certificate' },
  { type: 'store_photo', label: 'Storefront photo' }
];

const fieldClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#056B4E] focus:bg-white';

export const ShopApplicationModal: React.FC = () => {
  const {
    currentUser,
    isShopApplicationModalOpen,
    closeShopApplicationModal,
    submitShopApplication,
    registerClient,
    signInWithEmail,
    showToast
  } = useMarketplace();

  const [applicantFullName, setApplicantFullName] = useState('');
  const [accountPassword, setAccountPassword] = useState('');
  const [accountMode, setAccountMode] = useState<'signup' | 'signin'>('signup');

  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [tagline, setTagline] = useState('');
  const [province, setProvince] = useState('');
  const [district, setDistrict] = useState('');
  const [sector, setSector] = useState('');
  const [cell, setCell] = useState('');
  const [street, setStreet] = useState('');
  const [shopGpsCoordinates, setShopGpsCoordinates] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locatingShop, setLocatingShop] = useState(false);
  const [shopLocationMessage, setShopLocationMessage] = useState('');
  const businessSearchRef = useRef<HTMLInputElement>(null);
  const googleAutocompleteRef = useRef<any>(null);
  const [momoMerchantCode, setMomoMerchantCode] = useState('');
  const [momoAccountName, setMomoAccountName] = useState('');
  const [documents, setDocuments] = useState<Partial<Record<ShopDocumentType, File | null>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isShopApplicationModalOpen || !businessSearchRef.current || !import.meta.env.VITE_GOOGLE_MAPS_API_KEY) return;
    let listener: { remove: () => void } | undefined;
    void loadGooglePlaces().then(() => {
      const googleMaps = window.google?.maps;
      if (!googleMaps || !businessSearchRef.current) return;
      const autocomplete = new googleMaps.places.Autocomplete(businessSearchRef.current, {
        fields: ['name', 'formatted_address', 'geometry'],
        componentRestrictions: { country: 'rw' },
        locationBias: { center: { lat: -1.9403, lng: 29.8739 }, radius: 1000 }
      });
      googleAutocompleteRef.current = autocomplete;
      listener = autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace();
        if (place.name) setName(place.name);
        if (place.formatted_address) setStreet(place.formatted_address);
        const point = place.geometry?.location;
        if (point) {
          setShopGpsCoordinates({ latitude: point.lat(), longitude: point.lng() });
          setShopLocationMessage(`Google listing selected: ${place.name || 'business'}. Its mapped location will be saved.`);
        }
      });
    }).catch((error: unknown) => {
      setShopLocationMessage(error instanceof Error ? error.message : 'Google Business search is unavailable.');
    });
    return () => { listener?.remove(); googleAutocompleteRef.current = null; };
  }, [isShopApplicationModalOpen]);

  if (!isShopApplicationModalOpen) return null;

  const applicationStatus = currentUser?.shopApplicationStatus;
  const hasExistingApplication =
    applicationStatus === 'Pending' ||
    applicationStatus === 'Active' ||
    applicationStatus === 'Suspended' ||
    applicationStatus === 'Rejected';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!shopGpsCoordinates) {
      setShopLocationMessage('Set the shop location with GPS or select its Google Business listing before submitting.');
      return;
    }
    const missingDocument = requiredDocuments.find((document) => !documents[document.type]);
    if (missingDocument) {
      showToast(`Upload the required document: ${missingDocument.label}.`, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!currentUser) {
        if (accountMode === 'signin') {
          if (!email || !accountPassword) {
            showToast('Enter your account email and password.', 'error');
            setIsSubmitting(false);
            return;
          }
          await signInWithEmail(email, accountPassword);
        } else {
          if (!applicantFullName || !email || !phone || !accountPassword) {
            showToast('Please fill out your account name, email, phone, and password.', 'error');
            setIsSubmitting(false);
            return;
          }
          if (accountPassword.length < 6) {
            showToast('Password must be at least 6 characters.', 'error');
            setIsSubmitting(false);
            return;
          }
          const signedIn = await registerClient(applicantFullName, email, phone, accountPassword);
          if (!signedIn) {
            setAccountMode('signin');
            showToast('Verify the email code in the sign-in window, then return here and submit your shop application.', 'info');
            setIsSubmitting(false);
            return;
          }
        }
      }

      const shopSlug = name
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      const applicationDocuments = requiredDocuments.map(
        ({ type }) => ({ type, file: documents[type]! }) satisfies ShopApplicationDocument
      );

      await submitShopApplication({
        name,
        slug: shopSlug,
        category,
        phone,
        email,
        tagline,
        province,
        district,
        sector,
        cell,
        street,
        landmark: '',
        momoMerchantCode,
        momoAccountName,
        gpsCoordinates: shopGpsCoordinates,
        documents: applicationDocuments
      });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to submit shop application.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm">
      <section
        aria-labelledby="shop-application-title"
        className="relative my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={closeShopApplicationModal}
          aria-label="Close shop application"
          className="absolute right-4 top-4 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 pr-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#056B4E]">Merchant onboarding</p>
          <h1 id="shop-application-title" className="mt-1 text-2xl font-bold text-gray-900">
            {hasExistingApplication ? 'Shop application status' : 'Apply to open a shop'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {hasExistingApplication
              ? 'You can use your customer account while the application is being reviewed.'
              : 'Submit your business details and documents. Seller tools unlock after admin approval.'}
          </p>
        </div>

        {hasExistingApplication ? (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="text-sm font-bold text-amber-900">
              Application status: {applicationStatus}
            </p>
            <p className="mt-1 text-sm text-amber-800">
              {applicationStatus === 'Pending'
                ? 'Our team is reviewing your documents. You will be able to access the seller portal after approval.'
                : applicationStatus === 'Active'
                  ? 'Your shop is approved. Sign in to access the seller portal.'
                  : applicationStatus === 'Rejected'
                    ? 'Your application was not approved. Contact Kora Market support if you need more information.'
                    : 'Your application is currently suspended. Contact Kora Market support for assistance.'}
            </p>
            {currentUser?.shopApplicationRejectionReason && applicationStatus === 'Rejected' && (
              <p className="mt-3 rounded-xl bg-white/70 p-3 text-sm text-amber-950">
                Admin feedback: {currentUser.shopApplicationRejectionReason}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {!currentUser && (
              <div className="rounded-2xl border border-[#056B4E]/30 bg-[#EAF8F2]/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#03523B] uppercase tracking-wide">
                    {accountMode === 'signup' ? '1. Owner Account Details (New)' : '1. Sign in to Your Account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAccountMode(accountMode === 'signup' ? 'signin' : 'signup')}
                    className="text-xs text-[#056B4E] hover:underline font-bold cursor-pointer"
                  >
                    {accountMode === 'signup' ? 'Already have an account? Sign in' : 'New to Kora? Register here'}
                  </button>
                </div>

                {accountMode === 'signup' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-gray-700">
                      Your full name
                      <input
                        className={`${fieldClass} mt-1`}
                        required
                        value={applicantFullName}
                        onChange={(e) => setApplicantFullName(e.target.value)}
                        placeholder="e.g. Jean-Paul Mugisha"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Account password
                      <input
                        className={`${fieldClass} mt-1`}
                        type="password"
                        required
                        minLength={6}
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        placeholder="At least 6 characters"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-gray-700">
                      Account email
                      <input
                        className={`${fieldClass} mt-1`}
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="your@email.com"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Password
                      <input
                        className={`${fieldClass} mt-1`}
                        type="password"
                        required
                        value={accountPassword}
                        onChange={(e) => setAccountPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div>
              <h2 className="text-sm font-bold text-gray-900">{currentUser ? 'Shop information' : '2. Shop information'}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-gray-700">
                  Shop name
                  <input className={`${fieldClass} mt-1`} required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Category
                  <input className={`${fieldClass} mt-1`} required value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Groceries, Fashion..." />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Shop contact phone
                  <input className={`${fieldClass} mt-1`} type="tel" required minLength={7} value={phone} onChange={(event) => setPhone(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Shop contact email
                  <input className={`${fieldClass} mt-1`} type="email" value={email} onChange={(event) => setEmail(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700 sm:col-span-2">
                  Short description
                  <input className={`${fieldClass} mt-1`} value={tagline} onChange={(event) => setTagline(event.target.value)} maxLength={200} />
                </label>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">Shop location</h2>
              <p className="mt-1 text-xs text-gray-500">Set the shop’s real location with your phone GPS, or select its Google Business listing. A location pin is required.</p>
              <label className="mt-3 block text-xs font-semibold text-gray-700">
                Find your Google Business Profile
                <input
                  ref={businessSearchRef}
                  type="search"
                  placeholder="Find nearby businesses (within 1 km)"
                  className={`${fieldClass} mt-1`}
                  disabled={!import.meta.env.VITE_GOOGLE_MAPS_API_KEY}
                  onFocus={() => {
                    if (!navigator.geolocation) return;
                    navigator.geolocation.getCurrentPosition(({ coords }) => {
                      const gps = { latitude: coords.latitude, longitude: coords.longitude };
                      setShopGpsCoordinates(gps);
                      setShopLocationMessage('GPS found. Nearby Google listings are prioritized; choose your shop or keep this GPS location.');
                      googleAutocompleteRef.current?.setOptions({ locationBias: { center: { lat: gps.latitude, lng: gps.longitude }, radius: 1000 } });
                    }, () => setShopLocationMessage('Could not read phone GPS. Use the GPS button to retry.'), { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
                  }}
                />
                {!import.meta.env.VITE_GOOGLE_MAPS_API_KEY && (
                  <span className="mt-1 block font-normal text-gray-500">
                    Add a referrer-restricted Google Places API key to enable search. You can still use the GPS pin or enter the address.
                  </span>
                )}
              </label>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={locatingShop}
                onClick={() => {
                  setShopLocationMessage('');
                  if (!navigator.geolocation) {
                    setShopLocationMessage('This browser does not support GPS location. Enter the shop address below.');
                    return;
                  }
                  setLocatingShop(true);
                  navigator.geolocation.getCurrentPosition(
                    ({ coords }) => {
                      setShopGpsCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
                      setLocatingShop(false);
                    },
                    () => {
                      setShopLocationMessage('Could not get a GPS fix. You can still submit the written shop address.');
                      setLocatingShop(false);
                    },
                    { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 }
                  );
                }}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-[#056B4E]/20 bg-[#EAF8F2] px-4 py-2.5 text-sm font-bold text-[#056B4E] disabled:opacity-60"
              >
                {locatingShop ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Navigation className="h-4 w-4" />}
                {locatingShop ? 'Finding shop location…' : shopGpsCoordinates ? 'Shop GPS pin saved' : 'Use current shop GPS location'}
              </button>
              <button type="button" disabled={locatingShop} onClick={() => {
                if (!navigator.geolocation) {
                  setShopLocationMessage('This browser does not support GPS.');
                  return;
                }
                setLocatingShop(true);
                navigator.geolocation.getCurrentPosition(({ coords }) => {
                  setShopGpsCoordinates({ latitude: coords.latitude, longitude: coords.longitude });
                  setShopLocationMessage('Your phone GPS location will be used for this shop.');
                  googleAutocompleteRef.current?.setOptions({ locationBias: { center: { lat: coords.latitude, lng: coords.longitude }, radius: 1000 } });
                  setLocatingShop(false);
                }, () => {
                  setShopLocationMessage('Could not get a GPS fix. Allow location access and try again.');
                  setLocatingShop(false);
                }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
              }} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-bold text-gray-700 disabled:opacity-60">
                <Search className="h-4 w-4" /> Not my business — use GPS
              </button>
              </div>
              {shopGpsCoordinates && <p className="mt-1 text-xs text-emerald-700">{shopGpsCoordinates.latitude.toFixed(6)}, {shopGpsCoordinates.longitude.toFixed(6)}</p>}
              {shopLocationMessage && <p role="status" className="mt-1 text-xs text-amber-700">{shopLocationMessage}</p>}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-gray-700">
                  Province
                  <input className={`${fieldClass} mt-1`} required value={province} onChange={(event) => setProvince(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  District
                  <input className={`${fieldClass} mt-1`} required value={district} onChange={(event) => setDistrict(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Sector
                  <input className={`${fieldClass} mt-1`} required value={sector} onChange={(event) => setSector(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Cell
                  <input className={`${fieldClass} mt-1`} required value={cell} onChange={(event) => setCell(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Street / address
                  <input className={`${fieldClass} mt-1`} required value={street} onChange={(event) => setStreet(event.target.value)} />
                </label>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">MoMo Pay merchant details</h2>
              <p className="mt-1 text-xs text-gray-500">
                Enter the verified shop payment code and account name. They will be shown with the amount due for this shop at checkout.
              </p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-gray-700">
                  MoMo Pay code
                  <input className={`${fieldClass} mt-1`} required value={momoMerchantCode} onChange={(event) => setMomoMerchantCode(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Registered account name
                  <input className={`${fieldClass} mt-1`} required value={momoAccountName} onChange={(event) => setMomoAccountName(event.target.value)} />
                </label>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">Application documents</h2>
              <p className="mt-1 text-xs text-gray-500">Upload only the business registration, TIN, and storefront photo. PDF, JPG, PNG, or WebP; max 10 MB each.</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {requiredDocuments.map(({ type, label }) => (
                  <label key={type} className="rounded-xl border border-gray-200 p-3 text-xs font-semibold text-gray-700">
                    {label} <span className="text-rose-600">*</span>
                    <input
                      className="mt-2 block w-full text-xs"
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      required
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        setDocuments((previous) => ({ ...previous, [type]: file }));
                      }}
                    />
                    {documents[type] && (
                      <span className="mt-1 block truncate text-emerald-700">{documents[type]?.name}</span>
                    )}
                  </label>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-[#056B4E] py-3 font-bold text-white hover:bg-[#03523B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? <span className="inline-flex items-center justify-center gap-2"><LoaderCircle className="h-4 w-4 animate-spin" /> Uploading documents…</span> : 'Submit application'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
