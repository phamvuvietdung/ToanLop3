import React from 'react';
import { AdventureMonster } from '../../types';

interface MonsterSpriteProps {
  monster: AdventureMonster;
  state?: 'idle' | 'hurt' | 'defeated' | 'opened';
  size?: number;
  className?: string;
}

export const MonsterSprite: React.FC<MonsterSpriteProps> = ({
  monster,
  state = 'idle',
  size = 132,
  className = '',
}) => {
  const isBoss = Boolean(monster.isBoss);
  const isChest = monster.kind === 'chest';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 130 130"
      className={`overflow-visible select-none transition-transform duration-200 ${
        state === 'hurt' ? 'scale-90 opacity-80' : state === 'defeated' ? 'scale-50 opacity-0' : ''
      } ${className}`}
      role="img"
      aria-label={monster.name}
    >
      {/* Ground shadow */}
      <ellipse cx="65" cy="118" rx={isBoss ? 44 : 34} ry="7" fill="rgba(15, 23, 42, 0.2)" />

      {/* Treasure chest */}
      {isChest && (
        <g transform="translate(15, 36)">
          {/* Lid */}
          {state === 'opened' ? (
            <>
              <path
                d="M10 38 Q50 -2 90 38 Z"
                fill={monster.primaryColor}
                stroke="#1E293B"
                strokeWidth="3"
                transform="rotate(-24 14 38)"
              />
              {/* Glowing coins inside */}
              <circle cx="38" cy="36" r="7" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
              <circle cx="52" cy="32" r="8" fill="#FDE047" stroke="#B45309" strokeWidth="1.5" />
              <circle cx="66" cy="37" r="7" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
            </>
          ) : (
            <path
              d="M10 38 Q50 4 90 38 Z"
              fill={monster.primaryColor}
              stroke="#1E293B"
              strokeWidth="3"
            />
          )}
          {/* Box */}
          <rect x="10" y="38" width="80" height="44" rx="6" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          {/* Metal bands */}
          <rect x="24" y="38" width="9" height="44" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2" />
          <rect x="67" y="38" width="9" height="44" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2" />
          {/* Center lock */}
          <rect x="43" y="42" width="14" height="16" rx="3" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2" />
          <circle cx="50" cy="49" r="2.5" fill="#1E293B" />
        </g>
      )}

      {/* Slime */}
      {monster.kind === 'slime' && (
        <g>
          <path
            d="M22 104 Q20 44 65 40 Q110 44 108 104 Q108 114 65 114 Q22 114 22 104 Z"
            fill={monster.primaryColor}
            stroke="#1E293B"
            strokeWidth="3"
          />
          <ellipse cx="48" cy="58" rx="14" ry="8" fill={monster.accentColor} opacity="0.65" />
          <circle cx="48" cy="78" r="6" fill="#1E293B" />
          <circle cx="50" cy="76" r="2" fill="#FFFFFF" />
          <circle cx="82" cy="78" r="6" fill="#1E293B" />
          <circle cx="84" cy="76" r="2" fill="#FFFFFF" />
          <path d="M56 92 Q65 100 74 92" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Goblin / cute mischievous forest creature */}
      {monster.kind === 'goblin' && (
        <g>
          {/* Ears */}
          <path d="M30 56 L10 46 L26 70 Z" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="2.5" />
          <path d="M100 56 L120 46 L104 70 Z" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="2.5" />
          {/* Body */}
          <rect x="34" y="76" width="62" height="36" rx="16" fill={monster.accentColor} stroke="#1E293B" strokeWidth="3" />
          {/* Head */}
          <circle cx="65" cy="60" r="32" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <circle cx="52" cy="58" r="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          <circle cx="51" cy="58" r="3.5" fill="#1E293B" />
          <circle cx="78" cy="58" r="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          <circle cx="77" cy="58" r="3.5" fill="#1E293B" />
          <path d="M50 74 Q65 84 80 74" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M40 48 L56 52 M90 48 L74 52" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Golem / Stone Guardian */}
      {monster.kind === 'golem' && (
        <g>
          <rect x="18" y="48" width="22" height="46" rx="8" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <rect x="90" y="48" width="22" height="46" rx="8" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <rect x="32" y="34" width="66" height="72" rx="14" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <rect x="44" y="48" width="42" height="22" rx="6" fill="#1E293B" />
          <circle cx="55" cy="59" r="5" fill={monster.accentColor} />
          <circle cx="75" cy="59" r="5" fill={monster.accentColor} />
          <polygon points="65,78 75,88 65,98 55,88" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2" />
        </g>
      )}

      {/* Crab */}
      {monster.kind === 'crab' && (
        <g>
          {/* Claws */}
          <path d="M26 68 Q6 52 24 38 Q30 50 40 56 Z" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <path d="M104 68 Q124 52 106 38 Q100 50 90 56 Z" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          {/* Legs */}
          <path d="M38 96 L22 110 M46 102 L34 114 M92 96 L108 110 M84 102 L96 114" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          {/* Shell */}
          <ellipse cx="65" cy="78" rx="38" ry="28" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <ellipse cx="65" cy="84" rx="22" ry="12" fill={monster.accentColor} opacity="0.6" />
          {/* Eye stalks */}
          <line x1="50" y1="54" x2="46" y2="38" stroke="#1E293B" strokeWidth="3" />
          <line x1="80" y1="54" x2="84" y2="38" stroke="#1E293B" strokeWidth="3" />
          <circle cx="46" cy="36" r="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="46" cy="36" r="3.5" fill="#1E293B" />
          <circle cx="84" cy="36" r="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="84" cy="36" r="3.5" fill="#1E293B" />
          <path d="M52 80 Q65 90 78 80" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Owl */}
      {monster.kind === 'owl' && (
        <g>
          {/* Wings */}
          <ellipse cx="26" cy="78" rx="14" ry="24" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" transform="rotate(14 26 78)" />
          <ellipse cx="104" cy="78" rx="14" ry="24" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" transform="rotate(-14 104 78)" />
          {/* Body */}
          <ellipse cx="65" cy="72" rx="34" ry="40" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <ellipse cx="65" cy="86" rx="22" ry="20" fill={monster.accentColor} />
          {/* Ear tufts */}
          <polygon points="36,44 32,22 50,36" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="2.5" />
          <polygon points="94,44 98,22 80,36" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="2.5" />
          {/* Eyes & beak */}
          <circle cx="51" cy="58" r="11" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="51" cy="58" r="4.5" fill="#1E293B" />
          <circle cx="79" cy="58" r="11" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="79" cy="58" r="4.5" fill="#1E293B" />
          <polygon points="65,64 59,74 71,74" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
        </g>
      )}

      {/* Yeti */}
      {monster.kind === 'yeti' && (
        <g>
          <path d="M36 42 L26 24 L48 32 Z" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M94 42 L104 24 L82 32 Z" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="24" y="34" width="82" height="76" rx="34" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3" />
          <ellipse cx="65" cy="60" rx="26" ry="18" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="54" cy="58" r="5" fill="#FFFFFF" />
          <circle cx="54" cy="58" r="2.5" fill="#1E293B" />
          <circle cx="76" cy="58" r="5" fill="#FFFFFF" />
          <circle cx="76" cy="58" r="2.5" fill="#1E293B" />
          <path d="M52 84 Q65 92 78 84" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {/* Dragon */}
      {monster.kind === 'dragon' && (
        <g>
          {/* Wings */}
          <path d="M38 66 L6 38 L16 80 L38 82 Z" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2.5" />
          <path d="M92 66 L124 38 L114 80 L92 82 Z" fill={monster.accentColor} stroke="#1E293B" strokeWidth="2.5" />
          {/* Horns */}
          <polygon points="44,38 36,14 54,32" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
          <polygon points="86,38 94,14 76,32" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
          {/* Body & head */}
          <ellipse cx="65" cy="76" rx="32" ry="34" fill={monster.primaryColor} stroke="#1E293B" strokeWidth="3" />
          <ellipse cx="65" cy="88" rx="18" ry="16" fill={monster.accentColor} />
          <circle cx="52" cy="60" r="7" fill="#FEF08A" stroke="#1E293B" strokeWidth="2" />
          <circle cx="52" cy="60" r="3" fill="#1E293B" />
          <circle cx="78" cy="60" r="7" fill="#FEF08A" stroke="#1E293B" strokeWidth="2" />
          <circle cx="78" cy="60" r="3" fill="#1E293B" />
          <path d="M54 74 Q65 82 76 74" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      )}

      {/* Boss Golden Crown */}
      {isBoss && !isChest && (
        <g transform="translate(36, 4)">
          <path
            d="M4 28 L0 6 L16 17 L29 0 L42 17 L58 6 L54 28 Z"
            fill="#FACC15"
            stroke="#1E293B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <circle cx="29" cy="18" r="4" fill="#DC2626" />
        </g>
      )}
    </svg>
  );
};
