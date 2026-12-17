import { useState } from 'react';
import { Coffee } from 'lucide-react';

interface CoffeeImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function CoffeeImage({ src, alt, className = '' }: CoffeeImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-espresso via-mocha to-espresso text-gold/80 p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Coffee className="w-7 h-7 mb-1.5 text-gold" />
        <span className="font-editorial text-xs italic text-ivory/80 line-clamp-2">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
