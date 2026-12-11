import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { ShopApplicationDocument, ShopDocumentType } from '../types';
import { X } from 'lucide-react';

const requiredDocuments: { type: ShopDocumentType; label: string }[] = [
  { type: 'rdb', label: 'Business registration (RDB)' },
  { type: 'tin', label: 'TIN certificate' },
  { type: 'store_photo', label: 'Storefront photo' },
  { type: 'momo_proof', label: 'MoMo account proof' },
  { type: 'license', label: 'Operating license' }
];

const fieldClass =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#00A896] focus:bg-white';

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
  const [landmark, setLandmark] = useState('');
  const [momoMerchantCode, setMomoMerchantCode] = useState('');
  const [momoAccountName, setMomoAccountName] = useState('');
  const [documents, setDocuments] = useState<Record<ShopDocumentType, File | null>>({
    rdb: null,
    tin: null,
    store_photo: null,
    momo_proof: null,
    license: null
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isShopApplicationModalOpen) return null;

  const applicationStatus = currentUser?.shopApplicationStatus;
  const hasExistingApplication =
    applicationStatus === 'Pending' ||
    applicationStatus === 'Active' ||
    applicationStatus === 'Suspended' ||
    applicationStatus === 'Rejected';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
            showToast('Account created. Verify your email, then sign in to submit your shop application. The shop request has not been submitted yet.', 'info');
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
        landmark,
        momoMerchantCode,
        momoAccountName,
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
        className="relative my-auto max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl sm:p-8"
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
          <p className="text-xs font-bold uppercase tracking-wider text-[#00A896]">Merchant onboarding</p>
          <h1 id="shop-application-title" className="mt-1 text-2xl font-black text-gray-900">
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
              <div className="rounded-2xl border border-[#00A896]/30 bg-[#E6F7F5]/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#007A6D] uppercase tracking-wide">
                    {accountMode === 'signup' ? '1. Owner Account Details (New)' : '1. Sign in to Your Account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAccountMode(accountMode === 'signup' ? 'signin' : 'signup')}
                    className="text-xs text-[#00A896] hover:underline font-bold cursor-pointer"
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
                <label className="text-xs font-semibold text-gray-700">
                  Landmark
                  <input className={`${fieldClass} mt-1`} required value={landmark} onChange={(event) => setLandmark(event.target.value)} />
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
                  Merchant code
                  <input className={`${fieldClass} mt-1`} required value={momoMerchantCode} onChange={(event) => setMomoMerchantCode(event.target.value)} />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  Registered account name
                  <input className={`${fieldClass} mt-1`} required value={momoAccountName} onChange={(event) => setMomoAccountName(event.target.value)} />
                </label>
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">Required documents</h2>
              <p className="mt-1 text-xs text-gray-500">PDF, JPG, PNG, or WebP; maximum 10 MB per file.</p>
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
              className="w-full rounded-xl bg-[#00A896] py-3 font-bold text-white hover:bg-[#008B7A] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Uploading documents...' : 'Submit application'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
