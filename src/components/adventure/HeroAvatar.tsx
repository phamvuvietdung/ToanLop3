import React from 'react';
import { AdventureAppearance, AdventureEquipped } from '../../types';
import { getShopItemById } from '../../data/adventureCatalog';

export type HeroPose = 'idle' | 'walk' | 'attack' | 'hit' | 'celebrate';

interface HeroAvatarProps {
  appearance: AdventureAppearance;
  equipped: AdventureEquipped;
  pose?: HeroPose;
  size?: number;
  className?: string;
}

export const HeroAvatar: React.FC<HeroAvatarProps> = ({
  appearance,
  equipped,
  pose = 'idle',
  size = 128,
  className = '',
}) => {
  const outfit = getShopItemById(equipped.outfitId);
  const hat = getShopItemById(equipped.hatId);
  const weapon = getShopItemById(equipped.weaponId);
  const shield = getShopItemById(equipped.shieldId);

  const bodyColor = outfit ? outfit.primaryColor : appearance.starterShirtColor;
  const trimColor = outfit?.secondaryColor || '#FDE047';
  const accentColor = outfit?.accentColor || '#FFFFFF';

  const weaponTransform =
    pose === 'attack'
      ? 'rotate(48 82 78)'
      : pose === 'celebrate'
      ? 'rotate(-32 82 78)'
      : 'rotate(-8 82 78)';

  const leftArmTransform = pose === 'celebrate' ? 'rotate(-38 38 78)' : 'rotate(0 38 78)';
  const rightLegTransform = pose === 'walk' ? 'rotate(-16 60 100)' : 'rotate(0 60 100)';
  const leftLegTransform = pose === 'walk' ? 'rotate(16 46 100)' : 'rotate(0 46 100)';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 130"
      className={`overflow-visible select-none ${className}`}
      role="img"
      aria-label="Nhân vật phiêu lưu của bé"
    >
      {/* Ground shadow */}
      <ellipse cx="56" cy="122" rx="28" ry="6" fill="rgba(15, 23, 42, 0.18)" />

      {/* Flowing cape for scholar / gold armor */}
      {(outfit?.id === 'outfit_scholar' || outfit?.id === 'outfit_gold_armor') && (
        <path
          d="M36 68 L20 110 Q48 118 76 110 L70 68 Z"
          fill={outfit.id === 'outfit_gold_armor' ? '#DC2626' : '#1E3A8A'}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}

      {/* Back ponytail hair */}
      {appearance.hairStyle === 'ponytail' && (
        <path
          d="M32 40 Q12 46 16 68 Q24 62 34 52 Z"
          fill={appearance.hairColor}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}

      {/* Legs */}
      <g transform={leftLegTransform}>
        <rect x="40" y="96" width="13" height="20" rx="5" fill="#334155" stroke="#1E293B" strokeWidth="2" />
        <path d="M37 112 H55 Q57 119 51 120 H39 Q35 119 37 112 Z" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
      </g>
      <g transform={rightLegTransform}>
        <rect x="57" y="96" width="13" height="20" rx="5" fill="#334155" stroke="#1E293B" strokeWidth="2" />
        <path d="M55 112 H73 Q75 119 69 120 H57 Q53 119 55 112 Z" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
      </g>

      {/* Left arm + optional Shield */}
      <g transform={leftArmTransform}>
        <rect x="26" y="71" width="13" height="24" rx="6" fill={bodyColor} stroke="#1E293B" strokeWidth="2" />
        <circle cx="32" cy="96" r="5.5" fill={appearance.skinTone} stroke="#1E293B" strokeWidth="2" />

        {shield && (
          <g transform="translate(8, 72)">
            <path
              d="M2 8 Q2 2 16 2 Q30 2 30 8 V22 Q30 34 16 40 Q2 34 2 22 Z"
              fill={shield.primaryColor}
              stroke="#1E293B"
              strokeWidth="2.5"
            />
            <path
              d="M7 10 Q16 7 25 10 V21 Q25 29 16 34 Q7 29 7 21 Z"
              fill={shield.secondaryColor || '#FDE047'}
            />
            <polygon
              points="16,12 18.4,17 24,17.5 19.8,21 21,26.5 16,23.5 11,26.5 12.2,21 8,17.5 13.6,17"
              fill={shield.accentColor || '#FFFFFF'}
            />
          </g>
        )}
      </g>

      {/* Torso / Outfit */}
      <rect
        x="35"
        y="66"
        width="40"
        height="34"
        rx="10"
        fill={bodyColor}
        stroke="#1E293B"
        strokeWidth="2.5"
      />
      {/* Outfit details */}
      {outfit?.id === 'outfit_explorer' && (
        <>
          <line x1="55" y1="68" x2="55" y2="98" stroke="#0F172A" strokeWidth="1.5" opacity="0.4" />
          <rect x="35" y="84" width="40" height="6" fill={trimColor} stroke="#1E293B" strokeWidth="1.5" />
          <rect x="51" y="83" width="8" height="8" rx="1.5" fill={accentColor} stroke="#1E293B" strokeWidth="1.5" />
          <rect x="40" y="72" width="10" height="8" rx="2" fill={accentColor} opacity="0.8" />
        </>
      )}
      {outfit?.id === 'outfit_scholar' && (
        <>
          <path d="M44 67 L55 82 L66 67" fill="none" stroke={accentColor} strokeWidth="3" />
          <circle cx="46" cy="87" r="2.2" fill={accentColor} />
          <circle cx="64" cy="90" r="2" fill={accentColor} />
          <circle cx="55" cy="93" r="1.8" fill={trimColor} />
        </>
      )}
      {outfit?.id === 'outfit_wood_armor' && (
        <>
          <rect x="39" y="70" width="32" height="18" rx="4" fill="#92400E" stroke="#1E293B" strokeWidth="1.5" />
          <path d="M55 72 L61 79 L55 86 L49 79 Z" fill={trimColor} stroke="#1E293B" strokeWidth="1.5" />
          <rect x="35" y="86" width="40" height="5" fill="#14532D" stroke="#1E293B" strokeWidth="1.5" />
        </>
      )}
      {outfit?.id === 'outfit_gold_armor' && (
        <>
          <path d="M36 69 H74 L70 90 H40 Z" fill={trimColor} stroke="#1E293B" strokeWidth="2" />
          <polygon
            points="55,73 57.6,78.5 63.5,79.2 59.2,83.2 60.4,89 55,86 49.6,89 50.8,83.2 46.5,79.2 52.4,78.5"
            fill="#FFFFFF"
            stroke="#B45309"
            strokeWidth="1"
          />
          <rect x="35" y="89" width="40" height="5" fill="#DC2626" stroke="#1E293B" strokeWidth="1.5" />
        </>
      )}
      {!outfit && (
        <path d="M47 67 Q55 75 63 67" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.85" />
      )}

      {/* Right arm + Weapon */}
      <g transform={weaponTransform}>
        <rect x="72" y="70" width="13" height="24" rx="6" fill={bodyColor} stroke="#1E293B" strokeWidth="2" />
        <circle cx="79" cy="94" r="5.5" fill={appearance.skinTone} stroke="#1E293B" strokeWidth="2" />

        {/* Weapon visuals */}
        {weapon?.id === 'weapon_wood_sword' && (
          <g transform="translate(80, 42)">
            <rect x="2" y="42" width="6" height="14" rx="2" fill="#78350F" stroke="#1E293B" strokeWidth="1.5" />
            <rect x="-4" y="38" width="18" height="6" rx="2" fill="#D97706" stroke="#1E293B" strokeWidth="1.5" />
            <path d="M1 38 L5 4 L9 38 Z" fill="#C28840" stroke="#1E293B" strokeWidth="2" />
          </g>
        )}
        {weapon?.id === 'weapon_compass_staff' && (
          <g transform="translate(82, 26)">
            <rect x="1" y="16" width="6" height="56" rx="3" fill="#0369A1" stroke="#1E293B" strokeWidth="2" />
            <circle cx="4" cy="12" r="11" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
            <circle cx="4" cy="12" r="7" fill="#E0F2FE" />
            <polygon points="4,6 6.5,12 4,18 1.5,12" fill="#DC2626" />
          </g>
        )}
        {weapon?.id === 'weapon_thunder_blade' && (
          <g transform="translate(80, 28)">
            <rect x="2" y="54" width="6" height="15" rx="2" fill="#1E293B" />
            <rect x="-6" y="49" width="22" height="7" rx="3" fill="#FACC15" stroke="#1E293B" strokeWidth="2" />
            <path
              d="M1 49 L-2 26 L5 1 L12 26 L9 49 Z"
              fill="#38BDF8"
              stroke="#1E293B"
              strokeWidth="2"
            />
            <path d="M5 10 L1 28 L6 28 L3 44" fill="none" stroke="#FEF08A" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        )}
        {weapon?.id === 'weapon_star_wand' && (
          <g transform="translate(82, 24)">
            <rect x="1.5" y="20" width="6" height="52" rx="3" fill="#7C3AED" stroke="#1E293B" strokeWidth="2" />
            <polygon
              points="4.5,0 8.5,9 18,9.8 10.6,16 12.8,25.5 4.5,20.5 -3.8,25.5 -1.6,16 -9,9.8 0.5,9"
              fill="#FBBF24"
              stroke="#1E293B"
              strokeWidth="2"
            />
            <circle cx="4.5" cy="13" r="3" fill="#FFFFFF" />
          </g>
        )}
      </g>

      {/* Head */}
      <circle
        cx="55"
        cy="43"
        r="24"
        fill={appearance.skinTone}
        stroke="#1E293B"
        strokeWidth="2.5"
      />

      {/* Rosy cheeks */}
      <ellipse cx="40" cy="49" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.45" />
      <ellipse cx="70" cy="49" rx="4.5" ry="2.6" fill="#FB7185" opacity="0.45" />

      {/* Eyes */}
      {pose === 'hit' ? (
        <>
          <path d="M42 40 L48 44 L42 48" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M68 40 L62 44 L68 48" fill="none" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="46" cy="43" r="3.8" fill="#1E293B" />
          <circle cx="47.2" cy="41.6" r="1.4" fill="#FFFFFF" />
          <circle cx="64" cy="43" r="3.8" fill="#1E293B" />
          <circle cx="65.2" cy="41.6" r="1.4" fill="#FFFFFF" />
        </>
      )}

      {/* Mouth */}
      {pose === 'celebrate' || pose === 'attack' ? (
        <path d="M48 53 Q55 62 62 53 Z" fill="#E11D48" stroke="#1E293B" strokeWidth="1.5" />
      ) : pose === 'hit' ? (
        <circle cx="55" cy="56" r="3.5" fill="none" stroke="#1E293B" strokeWidth="2" />
      ) : (
        <path d="M49 53 Q55 59 61 53" fill="none" stroke="#1E293B" strokeWidth="2.3" strokeLinecap="round" />
      )}

      {/* Hair base */}
      {appearance.hairStyle === 'short' && (
        <path
          d="M31 40 Q32 17 55 17 Q78 17 79 40 Q74 29 66 29 Q58 34 49 28 Q38 29 31 40 Z"
          fill={appearance.hairColor}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}
      {appearance.hairStyle === 'spiky' && (
        <path
          d="M30 41 L28 28 L39 24 L42 13 L53 20 L62 12 L67 22 L79 22 L77 32 L80 41 Q70 28 58 30 Q47 26 30 41 Z"
          fill={appearance.hairColor}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}
      {appearance.hairStyle === 'bob' && (
        <path
          d="M28 52 Q26 17 55 17 Q84 17 82 52 L77 52 Q76 30 68 29 Q55 34 42 29 Q34 30 33 52 Z"
          fill={appearance.hairColor}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}
      {appearance.hairStyle === 'ponytail' && (
        <path
          d="M31 40 Q32 17 55 17 Q78 17 79 40 Q72 28 55 30 Q39 28 31 40 Z"
          fill={appearance.hairColor}
          stroke="#1E293B"
          strokeWidth="2"
        />
      )}

      {/* Equipped Hats */}
      {hat?.id === 'hat_explorer' && (
        <g transform="translate(0, -2)">
          <ellipse cx="55" cy="27" rx="34" ry="7" fill={hat.primaryColor} stroke="#1E293B" strokeWidth="2.2" />
          <path d="M36 26 Q38 8 55 8 Q72 8 74 26 Z" fill={hat.primaryColor} stroke="#1E293B" strokeWidth="2.2" />
          <rect x="36" y="21" width="38" height="5" fill={hat.secondaryColor || '#FDE047'} stroke="#1E293B" strokeWidth="1.5" />
        </g>
      )}
      {hat?.id === 'hat_wizard' && (
        <g transform="translate(0, -2)">
          <ellipse cx="55" cy="27" rx="32" ry="6.5" fill={hat.primaryColor} stroke="#1E293B" strokeWidth="2.2" />
          <path d="M35 26 L56 -4 L75 26 Z" fill={hat.primaryColor} stroke="#1E293B" strokeWidth="2.2" />
          <rect x="37" y="21" width="36" height="5" fill={hat.secondaryColor || '#FACC15'} stroke="#1E293B" strokeWidth="1.5" />
          <polygon points="56,7 57.8,11.5 62.5,12 58.8,15 59.8,19.5 56,17 52.2,19.5 53.2,15 49.5,12 54.2,11.5" fill="#FDE047" />
        </g>
      )}
      {hat?.id === 'hat_knight' && (
        <g transform="translate(0, -2)">
          <path d="M55 7 Q72 -3 78 14 Q67 16 55 12 Z" fill={hat.secondaryColor || '#E11D48'} stroke="#1E293B" strokeWidth="1.8" />
          <path d="M30 33 Q30 10 55 10 Q80 10 80 33 L73 33 Q72 22 55 22 Q38 22 37 33 Z" fill={hat.primaryColor} stroke="#1E293B" strokeWidth="2.2" />
          <rect x="52" y="10" width="6" height="14" fill={hat.accentColor || '#CBD5E1'} stroke="#1E293B" strokeWidth="1.2" />
        </g>
      )}
      {hat?.id === 'hat_crown' && (
        <g transform="translate(0, -1)">
          <path
            d="M34 25 L32 6 L44 16 L55 2 L66 16 L78 6 L76 25 Z"
            fill={hat.primaryColor}
            stroke="#1E293B"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <circle cx="55" cy="18" r="3.4" fill={hat.secondaryColor || '#EF4444'} stroke="#1E293B" strokeWidth="1" />
          <circle cx="42" cy="19" r="2.4" fill={hat.accentColor || '#38BDF8'} />
          <circle cx="68" cy="19" r="2.4" fill={hat.accentColor || '#38BDF8'} />
        </g>
      )}
    </svg>
  );
};
