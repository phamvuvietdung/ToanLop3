import React from 'react';

interface HouseVisualProps {
  level: number; // 1..4
  size?: number;
  className?: string;
}

export const HouseVisual: React.FC<HouseVisualProps> = ({ level, size = 240, className = '' }) => {
  const safeLevel = Math.max(1, Math.min(4, level));

  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 260 202"
      className={`overflow-visible select-none ${className}`}
      role="img"
      aria-label={`Ngôi nhà cấp ${safeLevel}`}
    >
      {/* Ground oval */}
      <ellipse cx="130" cy="186" rx="108" ry="12" fill="rgba(22, 101, 52, 0.25)" />

      {/* Level 1: Cozy wooden explorer tent */}
      {safeLevel === 1 && (
        <g>
          {/* Wooden flag */}
          <line x1="130" y1="36" x2="130" y2="66" stroke="#78350F" strokeWidth="4" />
          <polygon points="130,38 158,47 130,56" fill="#F59E0B" stroke="#1E293B" strokeWidth="2" />
          {/* Tent body */}
          <polygon points="130,62 46,180 214,180" fill="#FEF3C7" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="130,62 104,180 156,180" fill="#D97706" opacity="0.2" />
          {/* Tent entrance */}
          <polygon points="130,118 106,180 154,180" fill="#451A03" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M130 118 L106 180 L94 176 L124 118 Z" fill="#0EA5E9" stroke="#1E293B" strokeWidth="2" />
          <path d="M130 118 L154 180 L166 176 L136 118 Z" fill="#0EA5E9" stroke="#1E293B" strokeWidth="2" />
          {/* Camp lantern */}
          <circle cx="72" cy="166" r="8" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
          <rect x="68" y="174" width="8" height="8" rx="2" fill="#78350F" />
        </g>
      )}

      {/* Level 2: Warm red-roof cottage */}
      {safeLevel === 2 && (
        <g>
          {/* Chimney */}
          <rect x="166" y="42" width="22" height="44" rx="2" fill="#9A3412" stroke="#1E293B" strokeWidth="3" />
          {/* Puffs */}
          <circle cx="178" cy="30" r="7" fill="#FFFFFF" opacity="0.85" />
          <circle cx="188" cy="18" r="9" fill="#FFFFFF" opacity="0.7" />
          {/* Walls */}
          <rect x="56" y="96" width="148" height="86" rx="4" fill="#FEF3C7" stroke="#1E293B" strokeWidth="3.5" />
          {/* Roof */}
          <polygon points="36,102 130,36 224,102" fill="#DC2626" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Door */}
          <rect x="114" y="128" width="32" height="54" rx="14" fill="#92400E" stroke="#1E293B" strokeWidth="3" />
          <circle cx="138" cy="158" r="3" fill="#FDE047" />
          {/* Windows */}
          <rect x="70" y="118" width="30" height="30" rx="5" fill="#7DD3FC" stroke="#1E293B" strokeWidth="3" />
          <line x1="85" y1="118" x2="85" y2="148" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="70" y1="133" x2="100" y2="133" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="160" y="118" width="30" height="30" rx="5" fill="#7DD3FC" stroke="#1E293B" strokeWidth="3" />
          <line x1="175" y1="118" x2="175" y2="148" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="160" y1="133" x2="190" y2="133" stroke="#1E293B" strokeWidth="2.5" />
          {/* Flower bushes */}
          <circle cx="52" cy="176" r="10" fill="#16A34A" stroke="#1E293B" strokeWidth="2" />
          <circle cx="208" cy="176" r="10" fill="#16A34A" stroke="#1E293B" strokeWidth="2" />
          <circle cx="52" cy="172" r="3" fill="#F43F5E" />
          <circle cx="208" cy="172" r="3" fill="#FDE047" />
        </g>
      )}

      {/* Level 3: Two-story flower garden villa */}
      {safeLevel === 3 && (
        <g>
          {/* Side garden trees */}
          <circle cx="28" cy="138" r="18" fill="#15803D" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="24" y="152" width="8" height="28" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
          <circle cx="232" cy="138" r="18" fill="#15803D" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="228" y="152" width="8" height="28" fill="#78350F" stroke="#1E293B" strokeWidth="2" />
          {/* Lower floor */}
          <rect x="44" y="114" width="172" height="68" rx="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
          {/* Upper floor */}
          <rect x="66" y="56" width="128" height="62" rx="4" fill="#F0F9FF" stroke="#1E293B" strokeWidth="3.5" />
          {/* Roof */}
          <polygon points="52,60 130,16 208,60" fill="#0284C7" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Balcony */}
          <rect x="82" y="102" width="96" height="16" fill="#E0F2FE" stroke="#1E293B" strokeWidth="2.5" />
          {/* Balcony flowers */}
          <circle cx="96" cy="100" r="4" fill="#F43F5E" />
          <circle cx="110" cy="100" r="4" fill="#FACC15" />
          <circle cx="150" cy="100" r="4" fill="#F43F5E" />
          <circle cx="164" cy="100" r="4" fill="#FACC15" />
          {/* Grand door */}
          <rect x="112" y="132" width="36" height="50" rx="18" fill="#0369A1" stroke="#1E293B" strokeWidth="3" />
          <circle cx="140" cy="160" r="3" fill="#FDE047" />
          {/* Windows */}
          <rect x="58" y="132" width="36" height="28" rx="5" fill="#7DD3FC" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="166" y="132" width="36" height="28" rx="5" fill="#7DD3FC" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="92" y="68" width="28" height="26" rx="5" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="140" y="68" width="28" height="26" rx="5" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
        </g>
      )}

      {/* Level 4: Golden Treasure Castle */}
      {safeLevel === 4 && (
        <g>
          {/* Left tower */}
          <rect x="34" y="68" width="44" height="114" fill="#FEF9C3" stroke="#1E293B" strokeWidth="3" />
          <polygon points="26,72 56,22 86,72" fill="#0284C7" stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          <line x1="56" y1="6" x2="56" y2="22" stroke="#1E293B" strokeWidth="2.5" />
          <polygon points="56,6 76,12 56,18" fill="#E11D48" />
          {/* Right tower */}
          <rect x="182" y="68" width="44" height="114" fill="#FEF9C3" stroke="#1E293B" strokeWidth="3" />
          <polygon points="174,72 204,22 234,72" fill="#0284C7" stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          <line x1="204" y1="6" x2="204" y2="22" stroke="#1E293B" strokeWidth="2.5" />
          <polygon points="204,6 224,12 204,18" fill="#E11D48" />
          {/* Center keep */}
          <rect x="74" y="84" width="112" height="98" fill="#FFFBEB" stroke="#1E293B" strokeWidth="3.5" />
          {/* Tall center spire */}
          <rect x="102" y="42" width="56" height="46" fill="#FEF9C3" stroke="#1E293B" strokeWidth="3" />
          <polygon points="94,46 130,2 166,46" fill="#D97706" stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          <circle cx="130" cy="64" r="10" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
          {/* Battlements */}
          <rect x="74" y="76" width="16" height="12" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
          <rect x="170" y="76" width="16" height="12" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
          {/* Royal gate */}
          <path d="M104 182 V142 Q130 116 156 142 V182 Z" fill="#92400E" stroke="#1E293B" strokeWidth="3.5" />
          <line x1="130" y1="128" x2="130" y2="182" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="122" cy="160" r="3" fill="#FACC15" />
          <circle cx="138" cy="160" r="3" fill="#FACC15" />
          {/* Windows */}
          <rect x="48" y="96" width="16" height="24" rx="8" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="196" y="96" width="16" height="24" rx="8" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
          {/* Golden star crest */}
          <polygon points="130,94 134,102 143,103 136,109 138,118 130,113 122,118 124,109 117,103 126,102" fill="#FACC15" stroke="#B45309" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
};
