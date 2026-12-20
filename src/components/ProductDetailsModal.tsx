import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingCart, X, ChevronLeft, ChevronRight, Maximize2, Store, Zap } from 'lucide-react';
import type { Product, ProductVariant } from '../types';
import { colorSwatch, getProductPrice } from '../lib/product';

export interface ProductSelection {
  variantId?: string;
  attributes?: Record<string, string>;
  image?: string;
  size?: string;
  color?: string;
}

interface ProductDetailsModalProps {
  product: Product;
  onClose: () => void;
  onAdd: (product: Product, quantity: number, options: ProductSelection) => void;
  onBuyNow?: (product: Product, quantity: number, options: ProductSelection) => void;
}

const readFavorites = (): string[] => {
  try {
    const value = localStorage.getItem('kora-market-favorite-products');
    return value ? JSON.parse(value) as string[] : [];
  } catch { return []; }
};

const variantAttributes = (variants: ProductVariant[]) => [...new Set(variants.flatMap((variant) => Object.keys(variant.attributes || {})))];

export const ProductDetailsModal: React.FC<ProductDetailsModalProps> = ({ product, onClose, onAdd, onBuyNow }) => {
  const variants = product.variants || [];
  const attributeNames = variantAttributes(variants);
  const firstAvailable = variants.find((variant) => variant.isAvailable && variant.stock > 0) || variants[0];
  const [selectedAttributes, setSelectedAttributes] = useState<Record<string, string>>(firstAvailable?.attributes || {});
  const [quantity, setQuantity] = useState(1);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [expandedImage, setExpandedImage] = useState(false);
  const [favorites, setFavorites] = useState<string[]>(readFavorites);
  const gallery = [...new Set([product.image, ...(product.images || [])].filter((image): image is string => Boolean(image)))];
  const selectedVariant = variants.find((variant) => attributeNames.every((name) => variant.attributes[name] === selectedAttributes[name]));
  const legacyOptions: Record<string, string[]> = {};
  if (product.colors?.length) legacyOptions.Color = product.colors;
  if (product.sizes?.length) legacyOptions.Size = product.sizes;
  const optionNames = attributeNames.length ? attributeNames : Object.keys(legacyOptions);
  const canBuy = variants.length ? Boolean(selectedVariant?.isAvailable && (selectedVariant.stock || 0) > 0) : product.stock > 0;
  const stock = variants.length ? (selectedVariant?.stock || 0) : product.stock;
  const basePrice = selectedVariant?.price ?? product.price;
  const price = getProductPrice(product, basePrice);
  const selectedImage = selectedVariant?.image || gallery[galleryIndex] || product.image;
  const favorite = favorites.includes(product.id);

  const changeOption = (name: string, value: string) => {
    const next = { ...selectedAttributes, [name]: value };
    const compatible = variants.filter((variant) => Object.entries(next).every(([key, selected]) => !selected || variant.attributes[key] === selected));
    const available = compatible.find((variant) => variant.isAvailable && variant.stock > 0);
    setSelectedAttributes(available ? { ...available.attributes, [name]: value } : next);
    setQuantity(1);
  };
  const optionDisabled = (name: string, value: string) => {
    if (!variants.length) return false;
    return !variants.some((variant) => variant.isAvailable && variant.stock > 0 && variant.attributes[name] === value
      && Object.entries(selectedAttributes).every(([key, selected]) => key === name || !selected || variant.attributes[key] === selected));
  };
  const options: ProductSelection = {
    variantId: selectedVariant?.id,
    attributes: selectedVariant?.attributes || (Object.keys(selectedAttributes).length ? selectedAttributes : undefined),
    image: selectedVariant?.image || selectedImage,
    size: selectedAttributes.Size || selectedAttributes.size,
    color: selectedAttributes.Color || selectedAttributes.color
  };
  const toggleFavorite = () => {
    const next = favorite ? favorites.filter((id) => id !== product.id) : [...favorites, product.id];
    setFavorites(next);
    try { localStorage.setItem('kora-market-favorite-products', JSON.stringify(next)); } catch { /* Keep this page usable if storage is disabled. */ }
  };
  const moveGallery = (direction: number) => setGalleryIndex((index) => (index + direction + gallery.length) % gallery.length);

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label={`${product.name} details`} className="relative max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        <button type="button" onClick={onClose} aria-label="Close product details" className="absolute right-3 top-3 z-20 rounded-full bg-white/95 p-2 text-gray-600 shadow hover:bg-gray-100"><X className="h-5 w-5" /></button>
        <div className="grid gap-5 p-4 sm:gap-8 sm:p-7 md:grid-cols-2">
          <div>
            <div className="group relative aspect-square overflow-hidden rounded-2xl bg-gray-50">
              {selectedImage && <button type="button" onClick={() => setExpandedImage(true)} className="h-full w-full cursor-zoom-in" aria-label="View larger product image"><img src={selectedImage} alt={`${product.name}${Object.values(selectedAttributes).length ? `, ${Object.values(selectedAttributes).join(' ')}` : ''}`} className="h-full w-full object-contain p-5" /></button>}
              <button type="button" onClick={toggleFavorite} aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'} className="absolute left-3 top-3 rounded-full bg-white p-2.5 shadow transition hover:scale-105"><Heart className={`h-5 w-5 ${favorite ? 'fill-rose-500 text-rose-500' : 'text-gray-500'}`} /></button>
              {gallery.length > 1 && <><button type="button" aria-label="Previous image" onClick={() => moveGallery(-1)} className="absolute left-2 top-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronLeft className="h-5 w-5" /></button><button type="button" aria-label="Next image" onClick={() => moveGallery(1)} className="absolute right-2 top-1/2 rounded-full bg-white/90 p-2 shadow"><ChevronRight className="h-5 w-5" /></button></>}
              <button type="button" onClick={() => setExpandedImage(true)} aria-label="Expand image" className="absolute bottom-3 right-3 rounded-full bg-white/90 p-2 text-gray-600 shadow"><Maximize2 className="h-4 w-4" /></button>
            </div>
            {gallery.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto">{gallery.map((image, index) => <button type="button" key={image} onClick={() => setGalleryIndex(index)} className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${galleryIndex === index && !selectedVariant?.image ? 'border-[#056B4E]' : 'border-transparent'}`}><img src={image} alt={`${product.name} photo ${index + 1}`} className="h-full w-full object-cover" /></button>)}</div>}
          </div>
          <div className="flex flex-col gap-3 py-1">
            <p className="text-xs font-bold uppercase tracking-wide text-[#056B4E]">{product.category}</p>
            <h2 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{product.name}</h2>
            <p className="text-sm leading-relaxed text-gray-600">{product.description || 'Quality product from a local Kora Market shop.'}</p>
            <div className="flex items-center gap-2 rounded-xl bg-gray-50 p-3 text-sm"><Store className="h-4 w-4 text-[#056B4E]" /><span className="font-semibold text-gray-800">{product.shopName}</span></div>
            <p className="text-2xl font-bold text-[#056B4E]">{price.toLocaleString()} RWF {price < basePrice && <span className="ml-1 text-sm font-medium text-gray-400 line-through">{basePrice.toLocaleString()}</span>}<span className="text-xs font-medium text-gray-500"> / {product.unit || 'unit'}</span></p>
            {optionNames.map((name) => {
              const values = attributeNames.includes(name) ? [...new Set(variants.map((variant) => variant.attributes[name]).filter(Boolean))] : legacyOptions[name] || [];
              return <fieldset key={name}><legend className="mb-1.5 text-xs font-bold text-gray-700">{name}</legend><div className="flex flex-wrap gap-2">{values.map((value) => {
                const active = selectedAttributes[name] === value;
                const disabled = optionDisabled(name, value);
                const swatch = colorSwatch(name, value);
                return <button type="button" key={value} disabled={disabled} onClick={() => changeOption(name, value)} aria-pressed={active} className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition ${active ? 'border-[#056B4E] bg-emerald-50 text-[#056B4E]' : 'border-gray-200 bg-white text-gray-700'} disabled:cursor-not-allowed disabled:opacity-40`}>
                  {swatch && <span aria-hidden="true" className="h-4 w-4 rounded-full border border-black/15 shadow-inner" style={{ backgroundColor: swatch }} />}
                  {value}{disabled && <span className="text-[10px]">Out of stock</span>}
                </button>;
              })}</div></fieldset>;
            })}
            <p className={`text-xs font-semibold ${canBuy ? 'text-emerald-700' : 'text-rose-600'}`}>{canBuy ? `${stock} available` : (selectedVariant ? 'This combination is out of stock' : 'Select an available combination')}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
              <div className="flex items-center gap-2 rounded-xl border border-gray-200 p-1.5"><button type="button" aria-label="Decrease quantity" onClick={() => setQuantity((value) => Math.max(1, value - 1))} className="rounded-lg p-1.5 hover:bg-gray-100"><Minus className="h-4 w-4" /></button><span className="min-w-5 text-center text-sm font-bold">{quantity}</span><button type="button" aria-label="Increase quantity" disabled={!canBuy || quantity >= stock} onClick={() => setQuantity((value) => Math.min(stock, value + 1))} className="rounded-lg p-1.5 hover:bg-gray-100 disabled:opacity-40"><Plus className="h-4 w-4" /></button></div>
              <button type="button" disabled={!canBuy} onClick={() => { onAdd(product, quantity, options); onClose(); }} className="flex min-w-32 flex-1 items-center justify-center gap-2 rounded-xl bg-[#056B4E] px-3 py-3 text-xs font-bold text-white hover:bg-[#03523B] disabled:cursor-not-allowed disabled:opacity-50"><ShoppingCart className="h-4 w-4" />Add to cart</button>
              {onBuyNow && <button type="button" disabled={!canBuy} onClick={() => { onBuyNow(product, quantity, options); onClose(); }} className="flex min-w-28 items-center justify-center gap-2 rounded-xl border border-[#056B4E] px-3 py-3 text-xs font-bold text-[#056B4E] hover:bg-emerald-50 disabled:opacity-50"><Zap className="h-4 w-4" />Buy now</button>}
            </div>
          </div>
        </div>
        {expandedImage && <div role="presentation" className="fixed inset-0 z-[90] flex items-center justify-center bg-black/90 p-4" onClick={() => setExpandedImage(false)}><button type="button" aria-label="Close enlarged image" className="absolute right-4 top-4 rounded-full bg-white/10 p-3 text-white"><X className="h-6 w-6" /></button><img src={selectedImage} alt={product.name} className="max-h-full max-w-full object-contain" /></div>}
      </section>
    </div>
  );
};
