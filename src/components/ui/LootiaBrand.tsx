"use client";

export default function LootiaBrand({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <div className={`relative flex items-center gap-3 ${className}`}>
      <style jsx>{`
        @keyframes rgbMove {
          0% { filter: hue-rotate(0deg); }
          50% { filter: hue-rotate(45deg); }
          100% { filter: hue-rotate(0deg); }
        }
        .animate-rgb {
          animation: rgbMove 8s ease-in-out infinite;
        }
      `}</style>

      <svg 
        xmlns="http://www.w3.org/2000/svg" 
        viewBox="0 0 380 120" 
        width="100%" 
        height="100%" 
        className="animate-rgb"
        style={{ backgroundColor: 'transparent' }}
      >
        <defs>
          <linearGradient id="speedBorderBrand" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00F59B" />
            <stop offset="50%" stopColor="#00D2FF" />
            <stop offset="100%" stopColor="#6C5CE7" />
          </linearGradient>

          <linearGradient id="lootiaLetterGradBrand" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00F59B" />
            <stop offset="45%" stopColor="#00D2FF" />
            <stop offset="85%" stopColor="#A29BFE" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <linearGradient id="rhombusBgBrand" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#141B26" />
            <stop offset="100%" stopColor="#080B10" />
          </linearGradient>

          <filter id="esportsGlowBrand" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        {/* Isologo (Rombo Izquierda) */}
        <g transform="translate(60, 60) skewX(-12)" filter="url(#esportsGlowBrand)">
          <polygon points="0,-48 42,-3 0,48 -42,3" 
                   fill="url(#rhombusBgBrand)" 
                   stroke="url(#speedBorderBrand)" 
                   strokeWidth="3.5" 
                   strokeLinejoin="round" />

          <polygon points="0,-38 33,-2 0,38 -33,2" 
                   fill="none" 
                   stroke="#00F59B" 
                   strokeWidth="1.2" 
                   strokeDasharray="4,2" 
                   opacity="0.6" />

          <path d="M -10,-21 L 0,-21 L 0,10 L 16,10 L 16,18 L -10,18 Z" fill="#FFFFFF" />
          <path d="M 6,-10 L 18,-10 L 12,-3 L 1,-3 Z" fill="#00F59B" />
        </g>

        {/* Texto LOOTIA (Derecha) */}
        <g transform="translate(135, 76) skewX(-12)" filter="url(#esportsGlowBrand)">
          <text 
            textAnchor="start" 
            fontSize="54" 
            fontWeight="900" 
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="6" 
            fill="url(#lootiaLetterGradBrand)"
            style={{ textTransform: 'uppercase' }}
          >
            LOOTIA
          </text>

          <path d="M 2,8 L 195,8 L 205,12 L -8,12 Z" fill="#00F59B" opacity="0.9" />
          <path d="M -15,11 L -5,11 L -9,14 L -19,14 Z" fill="#6C5CE7" />
        </g>
      </svg>
    </div>
  );
}
