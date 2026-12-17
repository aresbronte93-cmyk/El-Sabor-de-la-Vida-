interface BrandLogoProps {
  subtitle?: string;
  animated?: boolean;
}

export function BrandLogo({
  subtitle = 'Café Americano · Parisino',
  animated = true,
}: BrandLogoProps) {
  return (
    <div className="flex items-center gap-3 group">
      <div className="w-11 h-11 rounded-full border border-gold/60 flex items-center justify-center bg-espresso/80 group-hover:border-gold transition-colors shrink-0">
        <svg
          className="w-7 h-7 text-gold"
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            className={animated ? 'steam-path' : ''}
            d="M26 20C26 16 29 14 27 10"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            className={animated ? 'steam-path-2' : ''}
            d="M35 18C35 14 38 12 36 8"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M16 27H44V35C44 43.2843 37.2843 50 29 50H31C22.7157 50 16 43.2843 16 35V27Z"
            stroke="currentColor"
            strokeWidth="2"
            fill="rgba(198,163,95,0.12)"
          />
          <path
            d="M44 30H48C51.3137 30 54 32.6863 54 36C54 39.3137 51.3137 42 48 42H43"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M12 53H48"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <circle cx="30" cy="36" r="2" fill="currentColor" />
        </svg>
      </div>
      <div className="leading-tight">
        <span className="block font-editorial text-xl sm:text-2xl font-semibold tracking-wide text-ivory whitespace-nowrap">
          El Sabor de la Vida
        </span>
        <span className="block text-[9px] uppercase tracking-[0.28em] text-gold font-medium whitespace-nowrap">
          {subtitle}
        </span>
      </div>
    </div>
  );
}
