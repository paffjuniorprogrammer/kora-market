import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import type { RiderApplicationDocumentType } from '../types';
import { X } from 'lucide-react';

const requiredDocuments: { type: RiderApplicationDocumentType; label: string }[] = [
  { type: 'national_id', label: 'National ID' },
  { type: 'driving_license', label: 'Driving license' },
  { type: 'insurance', label: 'Motorcycle insurance' }
];

const inputClass =
  'mt-1 w-full rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm outline-none focus:border-[#056B4E] focus:bg-white';

export const RiderApplicationModal: React.FC = () => {
  const {
    currentUser,
    isRiderApplicationModalOpen,
    closeRiderApplicationModal,
    submitRiderApplication,
    registerClient,
    signInWithEmail,
    showToast,
    deliveryRules
  } = useMarketplace();

  const [applicantFullName, setApplicantFullName] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantPassword, setApplicantPassword] = useState('');
  const [accountMode, setAccountMode] = useState<'signup' | 'signin'>('signup');
  const [agreementRead, setAgreementRead] = useState(false);
  const [agreementAccepted, setAgreementAccepted] = useState(false);

  const [motorcyclePlate, setMotorcyclePlate] = useState('');
  const [nationalIdNumber, setNationalIdNumber] = useState('');
  const [documents, setDocuments] = useState<Partial<Record<RiderApplicationDocumentType, File | null>>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isRiderApplicationModalOpen) return null;

  const hasExistingApplication = Boolean(currentUser?.riderApplicationId);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!deliveryRules.riderAgreementUrl || !agreementRead || !agreementAccepted) {
      showToast('Open and read the current rider agreement, then confirm it before applying.', 'error');
      return;
    }
    const missingDocument = requiredDocuments.find(({ type }) => !documents[type]);
    if (missingDocument) {
      showToast(`Upload the required document: ${missingDocument.label}.`, 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      if (!currentUser) {
        if (accountMode === 'signin') {
          if (!applicantEmail || !applicantPassword) {
            showToast('Enter your account email and password.', 'error');
            setIsSubmitting(false);
            return;
          }
          await signInWithEmail(applicantEmail, applicantPassword);
        } else {
          if (!applicantFullName || !applicantEmail || !applicantPhone || !applicantPassword) {
            showToast('Please fill out your name, email, phone, and password.', 'error');
            setIsSubmitting(false);
            return;
          }
          if (applicantPassword.length < 6) {
            showToast('Password must be at least 6 characters.', 'error');
            setIsSubmitting(false);
            return;
          }
          const signedIn = await registerClient(applicantFullName, applicantEmail, applicantPhone, applicantPassword);
          if (!signedIn) {
            setAccountMode('signin');
            showToast('Verify the email code in the sign-in window, then return here and submit your rider application.', 'info');
            setIsSubmitting(false);
            return;
          }
        }
      }

      await submitRiderApplication({
        motorcyclePlate,
        nationalIdNumber,
        agreementUrl: deliveryRules.riderAgreementUrl,
        agreementAccepted,
        documents: requiredDocuments.map(({ type }) => ({
          type,
          file: documents[type]!
        }))
      });
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to submit rider application.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm">
      <section className="relative my-auto max-h-[94vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-8">
        <button
          type="button"
          onClick={closeRiderApplicationModal}
          aria-label="Close rider application"
          className="absolute right-4 top-4 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
        >
          <X className="h-5 w-5" />
        </button>
        <p className="text-xs font-bold uppercase tracking-wider text-[#056B4E]">Rider onboarding</p>
        <h1 className="mt-1 pr-8 text-2xl font-bold text-gray-900">
          {hasExistingApplication ? 'Rider application status' : 'Apply to become a Kora rider'}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Approved riders use the Kora Rider mobile app; they cannot sign in to the marketplace website.
        </p>

        {hasExistingApplication && currentUser ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="font-bold text-amber-900">
              Application status: {currentUser.riderApplicationStatus}
            </p>
            <p className="mt-1 text-sm text-amber-800">
              {currentUser.riderApplicationStatus === 'Pending'
                ? 'Your documents are awaiting admin review. You can continue using your customer account while you wait.'
                : currentUser.riderApplicationStatus === 'Approved'
                  ? 'You are approved. Sign in using the Kora Rider mobile app.'
                  : 'Your application was not approved. Contact Kora Market support for assistance.'}
            </p>
            {currentUser.riderApplicationStatus === 'Rejected' && currentUser.riderApplicationRejectionReason && (
              <p className="mt-3 rounded-xl bg-white/70 p-3 text-sm text-amber-950">
                Admin feedback: {currentUser.riderApplicationRejectionReason}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            {!currentUser && (
              <div className="rounded-2xl border border-[#056B4E]/30 bg-[#EAF8F2]/40 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#03523B] uppercase tracking-wide">
                    {accountMode === 'signup' ? '1. Rider Account (New)' : '1. Sign in with Existing Account'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAccountMode(accountMode === 'signup' ? 'signin' : 'signup')}
                    className="text-xs text-[#056B4E] hover:underline font-bold cursor-pointer"
                  >
                    {accountMode === 'signup' ? 'Already have an account? Sign in' : 'New applicant? Register here'}
                  </button>
                </div>

                {accountMode === 'signup' ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-gray-700">
                      Your full name
                      <input
                        className={inputClass}
                        required
                        value={applicantFullName}
                        onChange={(e) => setApplicantFullName(e.target.value)}
                        placeholder="e.g. Eric Ndungutse"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Phone number
                      <input
                        className={inputClass}
                        type="tel"
                        required
                        value={applicantPhone}
                        onChange={(e) => setApplicantPhone(e.target.value)}
                        placeholder="+250 788..."
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Email address
                      <input
                        className={inputClass}
                        type="email"
                        required
                        value={applicantEmail}
                        onChange={(e) => setApplicantEmail(e.target.value)}
                        placeholder="your@email.com"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Account password
                      <input
                        className={inputClass}
                        type="password"
                        required
                        minLength={6}
                        value={applicantPassword}
                        onChange={(e) => setApplicantPassword(e.target.value)}
                        placeholder="At least 6 characters"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-gray-700">
                      Email
                      <input
                        className={inputClass}
                        type="email"
                        required
                        value={applicantEmail}
                        onChange={(e) => setApplicantEmail(e.target.value)}
                        placeholder="your@email.com"
                      />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Password
                      <input
                        className={inputClass}
                        type="password"
                        required
                        value={applicantPassword}
                        onChange={(e) => setApplicantPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            <div>
              <h2 className="text-sm font-bold text-gray-900">{currentUser ? 'Vehicle & Identification' : '2. Vehicle & Identification'}</h2>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {currentUser && (
                  <>
                    <label className="text-xs font-semibold text-gray-700">
                      Applicant
                      <input className={inputClass} value={currentUser.name} readOnly />
                    </label>
                    <label className="text-xs font-semibold text-gray-700">
                      Contact phone
                      <input className={inputClass} value={currentUser.phone} readOnly />
                    </label>
                  </>
                )}
                <label className="text-xs font-semibold text-gray-700">
                  Motorcycle plate
                  <input
                    className={inputClass}
                    required
                    minLength={3}
                    maxLength={20}
                    value={motorcyclePlate}
                    onChange={(event) => setMotorcyclePlate(event.target.value)}
                    placeholder="e.g. RAD 123 A"
                  />
                </label>
                <label className="text-xs font-semibold text-gray-700">
                  National ID number
                  <input
                    className={inputClass}
                    required
                    minLength={8}
                    maxLength={32}
                    value={nationalIdNumber}
                    onChange={(event) => setNationalIdNumber(event.target.value)}
                    placeholder="16 digits"
                  />
                </label>
              </div>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4">
              <h2 className="text-sm font-bold text-gray-900">Rider agreement</h2>
              <p className="mt-1 text-xs leading-5 text-gray-600">Open the agreement and read it before applying. The submit button stays unavailable until you confirm.</p>
              {deliveryRules.riderAgreementUrl ? (
                <a
                  href={deliveryRules.riderAgreementUrl}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setAgreementRead(true)}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-white px-3 py-2 text-xs font-bold text-[#056B4E] ring-1 ring-emerald-200 hover:bg-emerald-100"
                >
                  Open rider agreement (PDF)
                </a>
              ) : (
                <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold text-amber-800">The admin has not uploaded the rider agreement yet. You can save your application later.</p>
              )}
              <label className={`mt-3 flex items-start gap-2 text-xs leading-5 ${agreementRead ? 'text-gray-700' : 'text-gray-400'}`}>
                <input
                  type="checkbox"
                  className="mt-1 accent-[#056B4E]"
                  checked={agreementAccepted}
                  disabled={!agreementRead || !deliveryRules.riderAgreementUrl}
                  onChange={(event) => setAgreementAccepted(event.target.checked)}
                />
                <span>I have read and agree to the rider agreement.</span>
              </label>
            </div>

            <div>
              <h2 className="text-sm font-bold text-gray-900">Required documents</h2>
              <p className="mt-1 text-xs text-gray-500">National ID, driving license, and motorcycle insurance only. PDF, JPG, PNG, or WebP; maximum 10 MB each.</p>
              <div className="mt-3 space-y-2">
                {requiredDocuments.map(({ type, label }) => (
                  <label key={type} className="block rounded-xl border border-gray-200 p-3 text-xs font-semibold text-gray-700">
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
              disabled={isSubmitting || !deliveryRules.riderAgreementUrl || !agreementRead || !agreementAccepted}
              className="w-full rounded-xl bg-[#056B4E] py-3 font-bold text-white hover:bg-[#03523B] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? 'Uploading documents...' : 'Submit rider application'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
