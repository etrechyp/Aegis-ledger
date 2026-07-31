"use client";

export default function LootiaIcon({ className = "w-8 h-8" }: { className?: string }) {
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
        viewBox="0 0 200 200" 
        width="100%" 
        height="100%" 
        className="animate-rgb"
        style={{ backgroundColor: 'transparent' }}
      >
        <defs>
          <linearGradient id="speedBorderIcon" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00F59B" />
            <stop offset="50%" stopColor="#00D2FF" />
            <stop offset="100%" stopColor="#6C5CE7" />
          </linearGradient>

          <linearGradient id="rhombusBgIcon" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#141B26" />
            <stop offset="100%" stopColor="#080B10" />
          </linearGradient>

          <filter id="esportsGlowIcon" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="6" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>

        <g transform="translate(100, 100) skewX(-12)" filter="url(#esportsGlowIcon)">
          <polygon points="0,-75 65,-5 0,75 -65,5" 
                   fill="url(#rhombusBgIcon)" 
                   stroke="url(#speedBorderIcon)" 
                   strokeWidth="5" 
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
      </svg>
    </div>
  );
}
