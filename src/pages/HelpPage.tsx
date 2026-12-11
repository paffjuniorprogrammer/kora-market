import React from 'react';
import { useMarketplace } from '../context/MarketplaceContext';
import {
  ArrowDown,
  ArrowRight,
  Bike,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  LifeBuoy,
  Mail,
  MessageCircle,
  PackageCheck,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
} from 'lucide-react';

export const HelpPage: React.FC = () => {
  const { setCurrentPage, deliveryRules } = useMarketplace();
  const phone = deliveryRules.supportPhone || '+250 788 999 000';
  const whatsapp = deliveryRules.supportWhatsapp || phone;
  const email = deliveryRules.supportEmail || 'support@koramarket.rw';

  const services = [
    { icon: ShoppingBag, title: 'Shop local', copy: 'Browse products from local shops and discover what is available near you.' },
    { icon: Bike, title: 'Local delivery', copy: 'Choose delivery at checkout and follow your order from the orders page.' },
    { icon: Store, title: 'Sell on Kora', copy: 'Local businesses can apply to open a shop and manage their products.' },
    { icon: PackageCheck, title: 'Order updates', copy: 'Check your orders for payment, preparation, and delivery updates.' },
  ];

  const steps = [
    { number: '01', title: 'Choose a shop', copy: 'Set your delivery area, explore shops, or search for a product.' },
    { number: '02', title: 'Add to cart', copy: 'Select the products you want and review your cart before checkout.' },
    { number: '03', title: 'Place your order', copy: 'Provide the requested delivery details and complete the checkout steps.' },
    { number: '04', title: 'Follow delivery', copy: 'Use Orders & Tracking to see updates as your order is processed.' },
  ];

  const policies = [
    { label: 'Terms and conditions', href: deliveryRules.termsUrl },
    { label: 'Privacy policy', href: deliveryRules.privacyUrl },
    { label: 'Refund policy', href: deliveryRules.refundPolicyUrl },
  ].filter((item): item is { label: string; href: string } => Boolean(item.href));

  return (
    <div className="min-h-[calc(100vh-10rem)] bg-[#F7FAF8] text-slate-900">
      <section className="relative overflow-hidden border-b border-emerald-900/10 bg-gradient-to-br from-[#EAF8F2] via-white to-[#F4F8F6]">
        <div className="absolute -right-24 -top-28 h-96 w-96 rounded-full bg-emerald-300/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-800/10 bg-white px-3 py-1.5 text-xs font-bold text-[#056B4E] shadow-sm">
              <LifeBuoy className="h-4 w-4" /> Kora Market guide
            </div>
            <h1 className="text-4xl font-black tracking-tight text-[#102A22] sm:text-6xl">A better way to shop local.</h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
              Find trusted local businesses, order what you need, and get delivery updates in one place. Here is how Kora works and where to get help.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={() => setCurrentPage('shops')} className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-extrabold text-[#062219] transition hover:bg-emerald-400">
                Explore shops <ArrowRight className="h-4 w-4" />
              </button>
              <a href="#how-it-works" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-bold text-slate-700 shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50">
                How it works <ArrowDown className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <section aria-labelledby="services-title">
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#056B4E]">What you can do</p>
            <h2 id="services-title" className="mt-2 text-2xl font-black sm:text-3xl">Services for the whole community</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {services.map(({ icon: Icon, title, copy }) => (
              <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:border-emerald-300 hover:shadow-md">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#056B4E]"><Icon className="h-5 w-5" /></div>
                <h3 className="text-base font-extrabold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-title" className="scroll-mt-28">
          <div className="mb-7">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#056B4E]">Simple steps</p>
            <h2 id="how-title" className="mt-2 text-2xl font-black sm:text-3xl">How ordering works</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step) => (
              <article key={step.number} className="bg-white p-5 sm:p-6">
                <span className="text-sm font-black tracking-widest text-[#056B4E]">{step.number}</span>
                <h3 className="mt-4 font-extrabold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{step.copy}</p>
              </article>
            ))}
          </div>
          <div className="mt-4 flex items-start gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm leading-6 text-slate-700">
            <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-sky-700" />
            Delivery charges and payment options are shown during checkout before you confirm your order.
          </div>
        </section>

        <section aria-labelledby="policies-title" className="grid gap-8 lg:grid-cols-[1fr_0.85fr]">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#056B4E]">Your information and orders</p>
            <h2 id="policies-title" className="mt-2 text-2xl font-black sm:text-3xl">Policies & customer care</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600">Review the current Kora Market policies before ordering. These links open the full policy pages.</p>
            <div className="mt-6 space-y-3">
              {policies.length > 0 ? policies.map((policy) => (
                <a key={policy.label} href={policy.href} target="_blank" rel="noreferrer" className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-4 text-sm font-bold shadow-sm transition hover:border-emerald-300 hover:bg-emerald-50">
                  <span className="flex items-center gap-3"><ShieldCheck className="h-4 w-4 text-[#056B4E]" />{policy.label}</span>
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                </a>
              )) : <p className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">Policy links are not available right now. Contact support for assistance.</p>}
            </div>
          </div>

          <aside className="rounded-2xl border border-emerald-900/10 bg-white p-6 shadow-sm sm:p-7">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-[#056B4E]"><MessageCircle className="h-5 w-5" /></div>
            <h3 className="mt-5 text-xl font-black">Talk to our team</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">Need help with an order or using the marketplace? Contact Kora Market support.</p>
            <div className="mt-6 space-y-3 text-sm">
              <a href={`tel:${phone.replace(/\s/g, '')}`} className="flex items-center gap-3 text-slate-700 transition hover:text-[#056B4E]"><Phone className="h-4 w-4 text-[#056B4E]" />{phone}</a>
              <a href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-slate-700 transition hover:text-[#056B4E]"><MessageCircle className="h-4 w-4 text-[#056B4E]" />WhatsApp support</a>
              <a href={`mailto:${email}`} className="flex items-center gap-3 text-slate-700 transition hover:text-[#056B4E]"><Mail className="h-4 w-4 text-[#056B4E]" />{email}</a>
            </div>
          </aside>
        </section>

        <div className="flex flex-col items-start justify-between gap-4 border-t border-slate-200 pt-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2 text-sm text-slate-600"><CheckCircle2 className="h-4 w-4 text-[#056B4E]" />Supporting local businesses and shoppers.</div>
          <button onClick={() => setCurrentPage('home')} className="inline-flex items-center gap-1 text-sm font-bold text-[#056B4E] transition hover:text-[#03523B]">Back to home <ArrowRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
};
