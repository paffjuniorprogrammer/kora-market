import React, { Suspense, lazy } from 'react';
import { MarketplaceProvider, useMarketplace } from './context/MarketplaceContext';
import { Header } from './components/Header';
import { MobileBottomNav } from './components/MobileBottomNav';
import { CartDrawer } from './components/CartDrawer';
import { UploadProofModal } from './components/UploadProofModal';
import { AuthModal, CompleteProfileModal } from './components/AuthModal';
import { ShopApplicationModal } from './components/ShopApplicationModal';
import { RiderApplicationModal } from './components/RiderApplicationModal';
import { CheckCircle2, Info, AlertCircle, LoaderCircle } from 'lucide-react';

const HomePage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.HomePage })));
const ShopsPage = lazy(() => import('./pages/ShopsPage').then((module) => ({ default: module.ShopsPage })));
const ShopDetailPage = lazy(() => import('./pages/ShopDetailPage').then((module) => ({ default: module.ShopDetailPage })));
const OrdersPage = lazy(() => import('./pages/OrdersPage').then((module) => ({ default: module.OrdersPage })));
const HelpPage = lazy(() => import('./pages/HelpPage').then((module) => ({ default: module.HelpPage })));

const SellerDashboard = lazy(() =>
  import('./pages/SellerDashboard').then((module) => ({ default: module.SellerDashboard }))
);
const AdminControlPage = lazy(() =>
  import('./pages/AdminControlPage').then((module) => ({ default: module.AdminControlPage }))
);

const MarketplaceApp: React.FC = () => {
  const { currentPage, toasts, backendStatus, authLoading } = useMarketplace();

  const isSellerPortal = currentPage === 'seller';
  const isAdminPortal = currentPage === 'admin';
  const isClientInterface = !isSellerPortal && !isAdminPortal;

  return (
    <div className="min-h-screen bg-[#F8FAF9] flex flex-col justify-between selection:bg-[#056B4E]/15 font-sans antialiased text-slate-900 overflow-x-clip">
      
      {/* Main Client Navigation Header (visible on client pages) */}
      {isClientInterface && <Header />}

      {(backendStatus === 'error' || backendStatus === 'not-configured') && (
        <div
          role="status"
          className={`px-4 py-2 text-center text-xs font-semibold ${
            backendStatus === 'error'
              ? 'bg-rose-100 text-rose-800'
              : 'bg-amber-100 text-amber-900'
          }`}
        >
          {backendStatus === 'error'
            ? 'Could not load marketplace data. Check your Supabase project configuration and apply all database migrations.'
            : 'Supabase is not configured. Demo data is shown; authentication and applications are unavailable.'}
        </div>
      )}
      {/* Main Content Area */}
      <main className="flex-1 w-full">
        <Suspense fallback={<div role="status" className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center gap-3 px-4 text-center text-sm font-medium text-slate-500"><LoaderCircle className="h-7 w-7 animate-spin text-[#056B4E]" />Loading Kora Market…</div>}>
          {authLoading ? (
            <div role="status" className="mx-auto flex min-h-[50vh] max-w-7xl flex-col items-center justify-center gap-3 px-4 text-center text-sm font-medium text-slate-500">
              <LoaderCircle className="h-7 w-7 animate-spin text-[#056B4E]" />
              Checking your Kora Market session…
            </div>
          ) : <>
            {currentPage === 'home' && <HomePage />}
            {currentPage === 'shops' && <ShopsPage />}
            {currentPage === 'shop-detail' && <ShopDetailPage />}
            {(currentPage === 'orders' || currentPage === 'profile') && <OrdersPage />}
            {currentPage === 'seller' && <SellerDashboard />}
            {currentPage === 'admin' && <AdminControlPage />}
            {currentPage === 'help' && <HelpPage />}
          </>}
        </Suspense>
      </main>

      {/* Modals & Drawers */}
      <CartDrawer />
      <UploadProofModal />
      <AuthModal />
      <CompleteProfileModal />
      <ShopApplicationModal />
      <RiderApplicationModal />

      {/* Dedicated Client Mobile Bottom Navigation (only visible in client interface) */}
      {isClientInterface && <MobileBottomNav />}

      {/* Toast notifications */}
      <div
        aria-live="polite"
        aria-relevant="additions"
        className="fixed top-4 right-4 sm:right-6 z-[100] space-y-2 pointer-events-none max-w-sm w-[calc(100%-2rem)] sm:w-full"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto bg-[#13221C]/95 backdrop-blur-md text-white text-xs px-4 py-3 rounded-2xl shadow-xl flex items-center space-x-2.5 border border-white/10 animate-in fade-in slide-in-from-top-3 duration-200"
          >
            {toast.type === 'success' && <CheckCircle2 className="w-4 h-4 text-[#2DD4BF] shrink-0" />}
            {toast.type === 'info' && <Info className="w-4 h-4 text-sky-400 shrink-0" />}
            {toast.type === 'error' && <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />}
            <span className="font-semibold leading-snug">{toast.message}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default function App() {
  return (
    <MarketplaceProvider>
      <MarketplaceApp />
    </MarketplaceProvider>
  );
}
