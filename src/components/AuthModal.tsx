import React, { useEffect, useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { Lock, Mail, Phone, User, X } from 'lucide-react';

type AuthMode = 'login' | 'register';

const inputClassName =
  'w-full rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm outline-none transition focus:border-[#00A896] focus:bg-white';

export const AuthModal: React.FC = () => {
  const {
    isAuthModalOpen,
    closeLoginModal,
    signInWithEmail,
    registerClient,
    signInWithGoogle,
    openShopApplicationModal,
    showToast
  } = useMarketplace();

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const resetLoadingOnPageRestore = (event: PageTransitionEvent) => {
      if (event.persisted) setIsSubmitting(false);
    };

    window.addEventListener('pageshow', resetLoadingOnPageRestore);
    return () => window.removeEventListener('pageshow', resetLoadingOnPageRestore);
  }, []);

  if (!isAuthModalOpen) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);

    try {
      if (mode === 'register') {
        if (password.length < 8) {
          throw new Error('Use a password with at least 8 characters.');
        }
        if (password !== confirmPassword) {
          throw new Error('The passwords do not match.');
        }
        if (!acceptedTerms) {
          throw new Error('Accept the Terms of Service and Privacy Policy to continue.');
        }
        const signedIn = await registerClient(name, email, phone, password);
        if (!signedIn) setMode('login');
        return;
      }

      await signInWithEmail(email, password);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Authentication failed.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setIsSubmitting(true);
    try {
      await signInWithGoogle();
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Google sign-in failed.', 'error');
      setIsSubmitting(false);
    }
  };

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setPassword('');
    setConfirmPassword('');
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-black/60 p-3 backdrop-blur-sm">
      <section
        aria-labelledby="auth-title"
        className="relative my-auto w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          onClick={closeLoginModal}
          aria-label="Close sign in"
          className="absolute right-4 top-4 rounded-full p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-800"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mb-6 pr-8">
          <p className="text-xs font-bold uppercase tracking-wider text-[#00A896]">Kora Market</p>
          <h1 id="auth-title" className="mt-1 text-2xl font-black text-gray-900">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            {mode === 'login'
              ? 'Sign in with your customer, shop, or administrator account.'
              : 'Register as a customer. Shop applications are submitted separately for review.'}
          </p>
        </div>

        <div className="mb-5 grid grid-cols-2 rounded-xl bg-gray-100 p-1 text-sm font-bold">
          <button
            type="button"
            onClick={() => switchMode('login')}
            className={`rounded-lg py-2 ${mode === 'login' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={() => switchMode('register')}
            className={`rounded-lg py-2 ${mode === 'register' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <label className="relative block">
                <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  autoComplete="name"
                  className={`${inputClassName} pl-10`}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Full name"
                  required
                  minLength={2}
                  maxLength={120}
                />
              </label>
              <label className="relative block">
                <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  autoComplete="tel"
                  className={`${inputClassName} pl-10`}
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="Phone number (e.g. +250 78...)"
                  type="tel"
                  required
                  minLength={7}
                />
              </label>
            </>
          )}

          <label className="relative block">
            <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              autoComplete="email"
              className={`${inputClassName} pl-10`}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="Email address"
              type="email"
              required
            />
          </label>

          <label className="relative block">
            <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              className={`${inputClassName} pl-10`}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Password"
              type="password"
              required
              minLength={mode === 'register' ? 8 : undefined}
            />
          </label>

          {mode === 'register' && (
            <>
              <label className="relative block">
                <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  autoComplete="new-password"
                  className={`${inputClassName} pl-10`}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="Re-enter password"
                  type="password"
                  required
                  minLength={8}
                />
              </label>
              <label className="flex items-start gap-2 text-xs leading-5 text-gray-600">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(event) => setAcceptedTerms(event.target.checked)}
                  className="mt-1 accent-[#00A896]"
                  required
                />
                <span>
                  I agree to the Terms of Service and Privacy Policy.
                </span>
              </label>
            </>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#00A896] py-3 font-bold text-white transition hover:bg-[#008B7A] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign in'
                : 'Create customer account'}
          </button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-gray-400">
          <span className="h-px flex-1 bg-gray-200" />
          <span>or</span>
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => void handleGoogleSignIn()}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 disabled:opacity-60"
        >
          <span aria-hidden="true" className="text-base font-black text-[#4285F4]">G</span>
          Continue with Google
        </button>

        <div className="mt-6 border-t border-gray-100 pt-4 text-center">
          <p className="text-xs text-gray-500">Want to sell on Kora?</p>
          <button
            type="button"
            onClick={() => {
              closeLoginModal();
              openShopApplicationModal();
            }}
            className="mt-1 text-sm font-bold text-[#00A896] hover:underline"
          >
            Apply to open a shop
          </button>
        </div>
      </section>
    </div>
  );
};

export const CompleteProfileModal: React.FC = () => {
  const { currentUser, profileCompletionRequired, completeRequiredProfile, showToast } = useMarketplace();
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!profileCompletionRequired || !currentUser) return null;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      await completeRequiredProfile(phone, acceptedTerms);
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Unable to save your profile.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4">
      <section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <p className="text-xs font-bold uppercase tracking-wider text-[#00A896]">One more step</p>
        <h2 className="mt-1 text-2xl font-black text-gray-900">Complete your profile</h2>
        <p className="mt-2 text-sm text-gray-500">
          Add a phone number for delivery coordination and accept our terms to continue.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <label className="block text-sm font-semibold text-gray-700">
            Phone number
            <input
              className={`${inputClassName} mt-1`}
              type="tel"
              autoComplete="tel"
              minLength={7}
              required
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="+250 78..."
            />
          </label>
          <label className="flex items-start gap-2 text-xs leading-5 text-gray-600">
            <input
              type="checkbox"
              checked={acceptedTerms}
              onChange={(event) => setAcceptedTerms(event.target.checked)}
              className="mt-1 accent-[#00A896]"
              required
            />
            <span>I agree to the Terms of Service and Privacy Policy.</span>
          </label>
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-[#00A896] py-3 font-bold text-white hover:bg-[#008B7A] disabled:opacity-60"
          >
            {isSubmitting ? 'Saving...' : 'Continue'}
          </button>
        </form>
      </section>
    </div>
  );
};
