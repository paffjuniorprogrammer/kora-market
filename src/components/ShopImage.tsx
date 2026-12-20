import React, { useEffect, useState } from 'react';
import { Store } from 'lucide-react';

interface ShopImageProps {
  src?: string;
  name: string;
  className?: string;
  compact?: boolean;
}

export const ShopImage: React.FC<ShopImageProps> = ({ src, name, className = '', compact = false }) => {
  const [hasFailed, setHasFailed] = useState(!src);

  useEffect(() => {
    setHasFailed(!src);
  }, [src]);

  if (hasFailed || !src) {
    return (
      <div
        role="img"
        aria-label={`${name} shop image unavailable`}
        className={`flex items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-teal-50 to-cyan-100 text-[#056B4E] ${className}`}
      >
        {compact ? (
          <Store className="h-4 w-4 opacity-70" aria-hidden="true" />
        ) : (
          <div className="flex flex-col items-center gap-1 px-2 text-center">
            <Store className="h-7 w-7 opacity-70" aria-hidden="true" />
            <span className="max-w-full truncate text-xs font-bold">{name}</span>
          </div>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setHasFailed(true)}
      className={className}
    />
  );
};
