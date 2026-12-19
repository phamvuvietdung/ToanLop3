import React from 'react';
import { motion } from 'motion/react';
import { SieuLiMood } from '../types';

interface SieuLiAvatarProps {
  mood: SieuLiMood;
  size?: 'sm' | 'md' | 'lg';
}

export const SieuLiAvatar: React.FC<SieuLiAvatarProps> = ({ mood, size = 'md' }) => {
  const sizeClass =
    size === 'sm'
      ? 'w-14 h-14'
      : size === 'lg'
      ? 'w-28 h-28 md:w-32 md:h-32'
      : 'w-20 h-20 md:w-24 md:h-24';

  const getMotion = () => {
    switch (mood) {
      case 'victory':
      case 'smug':
        return { y: [0, -8, 0], rotate: [0, -3, 3, 0] };
      case 'shocked':
      case 'defeated':
        return { x: [-3, 3, -2, 2, 0] };
      case 'thinking':
        return { rotate: [-2, 2, -2] };
      case 'locked':
        return { scale: [1, 1.06, 1] };
      default:
        return { y: [0, -3, 0] };
    }
  };

  return (
    <motion.div
      animate={getMotion()}
      transition={{
        duration: mood === 'victory' || mood === 'smug' ? 0.8 : 2.2,
        repeat: mood === 'idle' || mood === 'thinking' || mood === 'victory' ? Infinity : 1,
        ease: 'easeInOut',
      }}
      className={`${sizeClass} relative flex-shrink-0 select-none`}
      aria-label="Nhân vật đối thủ Siêu lì"
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-md">
        <defs>
          <linearGradient id="slFur" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#EA580C" />
          </linearGradient>
          <linearGradient id="slHeadband" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E11D48" />
            <stop offset="100%" stopColor="#BE123C" />
          </linearGradient>
        </defs>

        {/* Headband fluttering tails on the right */}
        <path
          d="M 96 42 Q 112 34 116 48 Q 108 50 96 49 Z"
          fill="#BE123C"
          stroke="#881337"
          strokeWidth="2"
        />
        <path
          d="M 96 46 Q 110 52 112 63 Q 104 60 95 52 Z"
          fill="#E11D48"
          stroke="#881337"
          strokeWidth="1.5"
        />

        {/* Fox/Shiba ears */}
        <polygon
          points="20,48 16,12 46,32"
          fill="url(#slFur)"
          stroke="#9A3412"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon points="24,42 22,22 40,34" fill="#FED7AA" />

        <polygon
          points="100,48 104,12 74,32"
          fill="url(#slFur)"
          stroke="#9A3412"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <polygon points="96,42 98,22 80,34" fill="#FED7AA" />

        {/* Head */}
        <ellipse
          cx="60"
          cy="66"
          rx="42"
          ry="39"
          fill="url(#slFur)"
          stroke="#9A3412"
          strokeWidth="3"
        />

        {/* Spiky hair tuft */}
        <path
          d="M 46 28 L 54 15 L 60 26 L 68 13 L 74 29"
          fill="#C2410C"
          stroke="#9A3412"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* White lower face mask */}
        <path
          d="M 22 72 Q 38 66 60 72 Q 82 66 98 72 Q 94 102 60 104 Q 26 102 22 72 Z"
          fill="#FFF7ED"
        />

        {/* Red Determined Headband */}
        <path
          d="M 19 49 Q 60 40 101 49 L 100 60 Q 60 51 20 60 Z"
          fill="url(#slHeadband)"
          stroke="#881337"
          strokeWidth="2.2"
        />

        {/* Golden Lightning Badge on Headband */}
        <circle cx="60" cy="50" r="9.5" fill="#FFFBEB" stroke="#9F1239" strokeWidth="2" />
        <polygon
          points="62,43 55,51 60,51 58,57 65,49 60,49"
          fill="#F59E0B"
          stroke="#B45309"
          strokeWidth="0.8"
          strokeLinejoin="round"
        />

        {/* Blush cheeks */}
        <ellipse cx="32" cy="79" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.8" />
        <ellipse cx="88" cy="79" rx="6.5" ry="4" fill="#FDA4AF" opacity="0.8" />

        {/* Eyes & Eyebrows by mood */}
        {mood === 'victory' || mood === 'smug' ? (
          <>
            {/* Happy smug squinting eyes */}
            <path
              d="M 35 71 Q 43 62 51 71"
              fill="none"
              stroke="#431407"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M 69 71 Q 77 62 85 71"
              fill="none"
              stroke="#431407"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            {/* Determined eyebrows */}
            <path d="M 36 62 L 51 65" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
            <path d="M 84 62 L 69 65" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : mood === 'shocked' ? (
          <>
            {/* Big surprised eyes */}
            <circle cx="43" cy="70" r="7" fill="#FFFFFF" stroke="#431407" strokeWidth="2.5" />
            <circle cx="43" cy="70" r="2.8" fill="#431407" />
            <circle cx="77" cy="70" r="7" fill="#FFFFFF" stroke="#431407" strokeWidth="2.5" />
            <circle cx="77" cy="70" r="2.8" fill="#431407" />
            {/* Sweat drop */}
            <path
              d="M 94 60 Q 98 67 94 72 Q 90 67 94 60 Z"
              fill="#38BDF8"
              stroke="#0284C7"
              strokeWidth="1.2"
            />
          </>
        ) : mood === 'defeated' ? (
          <>
            {/* Stubborn swirling/determined teary eyes */}
            <path d="M 37 66 L 49 74 M 49 66 L 37 74" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
            <path d="M 71 66 L 83 74 M 83 66 L 71 74" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
            <ellipse cx="36" cy="78" rx="2.5" ry="4" fill="#38BDF8" />
            <ellipse cx="84" cy="78" rx="2.5" ry="4" fill="#38BDF8" />
          </>
        ) : mood === 'thinking' ? (
          <>
            {/* Eyes glancing upward thinking */}
            <circle cx="43" cy="68" r="5" fill="#431407" />
            <circle cx="44.5" cy="66" r="1.8" fill="#FFFFFF" />
            <circle cx="77" cy="68" r="5" fill="#431407" />
            <circle cx="78.5" cy="66" r="1.8" fill="#FFFFFF" />
            <path d="M 36 61 L 50 63" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
            <path d="M 70 60 Q 77 57 84 62" fill="none" stroke="#431407" strokeWidth="3" strokeLinecap="round" />
          </>
        ) : (
          <>
            {/* Determined fierce-cute eyes */}
            <circle cx="43" cy="70" r="5.5" fill="#431407" />
            <circle cx="41.5" cy="68" r="2" fill="#FFFFFF" />
            <circle cx="77" cy="70" r="5.5" fill="#431407" />
            <circle cx="75.5" cy="68" r="2" fill="#FFFFFF" />
            {/* Signature stubborn angled eyebrows */}
            <path d="M 35 61 L 51 66" stroke="#431407" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M 85 61 L 69 66" stroke="#431407" strokeWidth="3.2" strokeLinecap="round" />
          </>
        )}

        {/* Nose */}
        <path
          d="M 55 77 C 55 75, 65 75, 65 77 C 65 80, 60 83, 60 83 C 60 83, 55 80, 55 77 Z"
          fill="#431407"
        />

        {/* Mouth by mood */}
        {mood === 'victory' ? (
          <path
            d="M 49 85 Q 60 99 71 85 Z"
            fill="#F43F5E"
            stroke="#431407"
            strokeWidth="2.2"
          />
        ) : mood === 'smug' || mood === 'locked' ? (
          /* Cheeky confident smirk */
          <path
            d="M 52 87 Q 62 91 71 83"
            fill="none"
            stroke="#431407"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ) : mood === 'shocked' ? (
          <ellipse cx="60" cy="90" rx="6" ry="7" fill="#9F1239" stroke="#431407" strokeWidth="2" />
        ) : mood === 'defeated' ? (
          <path
            d="M 50 93 Q 60 85 70 93"
            fill="none"
            stroke="#431407"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ) : mood === 'thinking' ? (
          <path
            d="M 54 89 L 66 89"
            fill="none"
            stroke="#431407"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        ) : (
          /* Stubborn grinning smile */
          <path
            d="M 50 86 Q 60 94 70 86"
            fill="none"
            stroke="#431407"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        )}
      </svg>
    </motion.div>
  );
};
