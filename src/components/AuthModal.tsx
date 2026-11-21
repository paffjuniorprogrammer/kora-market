import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import { DEMO_USERS } from '../data/mockData';
import type { UserRole, User } from '../types';
import { 
  X, 
  ShoppingBag, 
  Store, 
  ShieldCheck, 
  ArrowRight, 
  Lock, 
  Mail, 
  CheckCircle2,
  Sparkles
} from 'lucide-react';

export const AuthModal: React.FC = () => {
  const { 
    isAuthModalOpen, 
    closeLoginModal, 
    loginUser, 
    authTargetRole, 
    currentUser 
  } = useMarketplace();

  const [activeTab, setActiveTab] = useState<'demo' | 'credentials'>('demo');
  const [selectedRole, setSelectedRole] = useState<UserRole>(authTargetRole || 'client');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Update selected role if modal was opened for a specific role
  React.useEffect(() => {
    if (authTargetRole) {
      setSelectedRole(authTargetRole);
    }
  }, [authTargetRole]);

  if (!isAuthModalOpen) return null;

  const handleSelectDemoUser = (role: UserRole) => {
    const user = DEMO_USERS[role];
    if (user) {
      loginUser(user);
    }
  };

  const handleManualLogin = (e: React.FormEvent) => {
    e.preventDefault();
    const demoUser = DEMO_USERS[selectedRole];
    const newUser: User = {
      id: demoUser?.id || `user-${Date.now()}`,
      name: email.split('@')[0] ? email.split('@')[0].replace('.', ' ') : demoUser?.name || 'User',
      email: email || demoUser?.email || 'user@kora.rw',
      phone: demoUser?.phone || '+250 788 123 456',
      role: selectedRole,
      shopId: selectedRole === 'seller' ? 'shop-fresh-market' : undefined,
      shopName: selectedRole === 'seller' ? 'Fresh Market' : undefined,
      avatar: demoUser?.avatar
    };
    loginUser(newUser);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-150">
      <div 
        className="w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#00A896] to-[#028090] text-white p-5 sm:p-6 relative">
          <button
            onClick={closeLoginModal}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center space-x-2 text-white/80 text-xs font-semibold uppercase tracking-wider mb-1">
            <Sparkles className="w-4 h-4 text-amber-300" />
            <span>Kora Market Access</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Select Your Portal
          </h2>
          <p className="text-xs sm:text-sm text-white/90 mt-1">
            Log in to access your customized interface (Customer, Shop, or Super Admin).
          </p>

          {/* Quick tab switcher */}
          <div className="flex items-center bg-black/20 p-1 rounded-2xl mt-4 max-w-xs">
            <button
              onClick={() => setActiveTab('demo')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'demo'
                  ? 'bg-white text-[#00A896] shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              1-Click Demo Logins
            </button>
            <button
              onClick={() => setActiveTab('credentials')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'credentials'
                  ? 'bg-white text-[#00A896] shadow-xs'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              Enter Password
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-4">
          {activeTab === 'demo' ? (
            <div className="space-y-3">
              <div className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Select your role to sign in:
              </div>

              {/* Client / Shopper Account */}
              <div 
                onClick={() => handleSelectDemoUser('client')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                  currentUser?.role === 'client'
                    ? 'border-[#00A896] bg-[#E6F7F5]/50'
                    : 'border-gray-100 hover:border-[#00A896]/50 bg-gray-50/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-gray-900 group-hover:text-[#00A896] transition-colors">
                        Client / Customer
                      </h4>
                      <span className="bg-emerald-100 text-emerald-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        Shopper
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Aline Mugisha · Browse products, add to cart, track motorcycle rider
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-[#00A896] text-gray-400 group-hover:text-[#00A896] flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>

              {/* Shop Owner / Seller Account */}
              <div 
                onClick={() => handleSelectDemoUser('seller')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                  currentUser?.role === 'seller'
                    ? 'border-[#00A896] bg-[#E6F7F5]/50'
                    : 'border-gray-100 hover:border-[#00A896]/50 bg-gray-50/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-gray-900 group-hover:text-[#00A896] transition-colors">
                        Shop Dashboard
                      </h4>
                      <span className="bg-blue-100 text-blue-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        Fresh Market
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Jean-Luc Habimana · Manage store stock, incoming orders & wholesale
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-[#00A896] text-gray-400 group-hover:text-[#00A896] flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>

              {/* Super Admin Account */}
              <div 
                onClick={() => handleSelectDemoUser('admin')}
                className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between group ${
                  currentUser?.role === 'admin'
                    ? 'border-[#00A896] bg-[#E6F7F5]/50'
                    : 'border-gray-100 hover:border-[#00A896]/50 bg-gray-50/60 hover:bg-white'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="text-sm font-bold text-gray-900 group-hover:text-[#00A896] transition-colors">
                        Super Admin Dashboard
                      </h4>
                      <span className="bg-purple-100 text-purple-800 text-[10px] font-extrabold px-2 py-0.5 rounded-full">
                        Platform Control
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Eric Manzi · Delivery rules, shop verification, commissions, riders
                    </p>
                  </div>
                </div>
                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 group-hover:border-[#00A896] text-gray-400 group-hover:text-[#00A896] flex items-center justify-center shrink-0 transition-colors">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleManualLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Select Target Portal Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedRole('client')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      selectedRole === 'client'
                        ? 'border-[#00A896] bg-[#E6F7F5] text-[#00A896]'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Customer
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRole('seller')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      selectedRole === 'seller'
                        ? 'border-[#00A896] bg-[#E6F7F5] text-[#00A896]'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Shop Owner
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedRole('admin')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      selectedRole === 'admin'
                        ? 'border-[#00A896] bg-[#E6F7F5] text-[#00A896]'
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    Super Admin
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={
                      selectedRole === 'client' ? 'aline@kora.rw' :
                      selectedRole === 'seller' ? 'seller@freshmarket.rw' : 'admin@kora.rw'
                    }
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#00A896] focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:border-[#00A896] focus:bg-white"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[#00A896] hover:bg-[#008B7A] text-white font-bold py-3 rounded-full text-xs sm:text-sm shadow-md transition-all cursor-pointer active:scale-95"
              >
                Sign In to Portal
              </button>
            </form>
          )}

          {/* Active user status footer */}
          {currentUser && (
            <div className="pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-[#00A896]" />
                <span>Currently active: <strong>{currentUser.name}</strong> ({currentUser.role})</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
