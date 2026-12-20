import type { Product } from '../types';

export const getProductPrice = (product: Product, basePrice = product.price): number => {
  const discount = Number(product.discount?.replace(/%$/, '') || 0);
  return discount > 0 && discount <= 100 ? Math.round(basePrice * (1 - discount / 100)) : basePrice;
};

export const productPriceLabel = (product: Product): string => {
  const prices = [...new Set((product.variants || []).filter((variant) => variant.isAvailable).map((variant) => getProductPrice(product, variant.price)))].sort((a, b) => a - b);
  if (prices.length > 1) return `${prices[0].toLocaleString()}–${prices[prices.length - 1].toLocaleString()} RWF`;
  return `${(prices[0] ?? getProductPrice(product)).toLocaleString()} RWF`;
};

export const productColorOptions = (product: Product): string[] => {
  const colorAttribute = Object.keys(product.variants?.[0]?.attributes || {}).find((name) => /color|colour/i.test(name));
  const variantColors = colorAttribute ? (product.variants || []).map((variant) => variant.attributes[colorAttribute]).filter(Boolean) : [];
  return [...new Set([...variantColors, ...(product.colors || [])])];
};

export const productAvailableStock = (product: Product): number => product.variants?.length
  ? product.variants.reduce((total, variant) => total + (variant.isAvailable ? variant.stock : 0), 0)
  : product.stock;

export const colorSwatch = (attributeName: string, value: string): string | null => {
  if (!/colou?r/i.test(attributeName)) return null;
  const colors: Record<string, string> = {
    black: '#171717', white: '#ffffff', red: '#ef4444', blue: '#3b82f6', navy: '#1e3a8a',
    green: '#22c55e', olive: '#65a30d', yellow: '#facc15', orange: '#f97316', pink: '#ec4899',
    purple: '#a855f7', brown: '#92400e', beige: '#d6c3a1', gray: '#9ca3af', grey: '#9ca3af',
    silver: '#cbd5e1', gold: '#eab308', cream: '#fff7d6', maroon: '#7f1d1d', turquoise: '#2dd4bf'
  };
  return colors[value.trim().toLowerCase()] || null;
};
