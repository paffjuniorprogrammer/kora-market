import React, { useState } from 'react';
import { Heart } from 'lucide-react';

const STORAGE_KEY = 'kora-market-favorite-products';

export const ProductFavoriteButton: React.FC<{ productId: string }> = ({ productId }) => {
  const [favorite, setFavorite] = useState(() => {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as string[];
      return stored.includes(productId);
    } catch { return false; }
  });

  const toggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    let stored: string[] = [];
    try { stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as string[]; } catch { /* Replace unreadable storage. */ }
    const next = stored.includes(productId) ? stored.filter((id) => id !== productId) : [...stored, productId];
    setFavorite(next.includes(productId));
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch { /* Keep the current control usable. */ }
  };

  return <button type="button" onClick={toggle} aria-label={favorite ? 'Remove from favorites' : 'Add to favorites'} aria-pressed={favorite} className="absolute right-2 top-2 z-10 rounded-full bg-white/95 p-2 text-gray-500 shadow-sm transition hover:scale-105 hover:text-rose-500"><Heart className={`h-4 w-4 ${favorite ? 'fill-rose-500 text-rose-500' : ''}`} /></button>;
};
