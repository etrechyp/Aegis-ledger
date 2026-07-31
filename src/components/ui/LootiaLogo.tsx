"use client";

export default function LootiaLogo({ className = "w-full h-auto" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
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
        viewBox="0 0 800 420" 
        width="100%" 
        height="100%" 
        className="animate-rgb"
        style={{ backgroundColor: 'transparent' }}
      >
        <defs>
          <linearGradient id="speedBorder" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00F59B" />
            <stop offset="50%" stopColor="#00D2FF" />
            <stop offset="100%" stopColor="#6C5CE7" />
          </linearGradient>

          <linearGradient id="lootiaLetterGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00F59B" />
            <stop offset="45%" stopColor="#00D2FF" />
            <stop offset="85%" stopColor="#A29BFE" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>

          <linearGradient id="rhombusBg" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#141B26" />
            <stop offset="100%" stopColor="#080B10" />
          </linearGradient>

          <filter id="esportsGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <g opacity="0.12" stroke="url(#speedBorder)" strokeWidth="2">
          <pattern id="speedGrid" width="40" height="40" patternUnits="userSpaceOnUse" patternTransform="skewX(-12)">
            <rect width="40" height="40" fill="none" />
            <path d="M 40 0 L 0 0 0 40" fill="none" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#speedGrid)" />
        </g>

        <g transform="translate(0, 5)">
          <g transform="translate(400, 115) skewX(-12)" filter="url(#esportsGlow)">
            <polygon points="0,-75 65,-5 0,75 -65,5" 
                     fill="url(#rhombusBg)" 
                     stroke="url(#speedBorder)" 
                     strokeWidth="4.5" 
                     strokeLinejoin="round" />

            <polygon points="0,-58 50,-4 0,58 -50,4" 
                     fill="none" 
                     stroke="#00F59B" 
                     strokeWidth="1.5" 
                     strokeDasharray="6,3" 
                     opacity="0.6" />

            <path d="M -15,-32 L 0,-32 L 0,15 L 24,15 L 24,28 L -15,28 Z" fill="#FFFFFF" />
            <path d="M 10,-15 L 28,-15 L 18,-5 L 2,-5 Z" fill="#00F59B" />
          </g>

          <g transform="translate(400, 260) skewX(-12)" filter="url(#esportsGlow)">
            <text 
              textAnchor="middle" 
              fontSize="76" 
              fontWeight="900" 
              fontFamily="system-ui, -apple-system, sans-serif"
              letterSpacing="9" 
              fill="url(#lootiaLetterGrad)"
              style={{ textTransform: 'uppercase' }}
            >
              LOOTIA
            </text>

            <path d="M -145,12 L 125,12 L 142,18 L -128,18 Z" fill="#00F59B" opacity="0.9" />
            <path d="M -165,16 L -153,16 L -158,20 L -170,20 Z" fill="#6C5CE7" />
          </g>

          <g transform="translate(400, 325) skewX(-12)">
            <text 
              textAnchor="middle" 
              fontSize="12" 
              fontWeight="800" 
              fontFamily="system-ui, -apple-system, sans-serif"
              letterSpacing="5" 
              fill="#8FA3B8"
            >
              THE SECURE GAMING ESCROW
            </text>
          </g>
        </g>
      </svg>
    </div>
  );
}
