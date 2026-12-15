/* ============================================================================
   RISOGRAPH PRINT + MINIMAL BOTANICAL ETCHING + 70S GROOVY STAMPS
   Combines crisp charcoal ink botanical linework with offset risograph fills,
   price-tag price-stamps, and groovy 70s sunbursts.

   CUSTOM ART HOOK: If you ever want to replace an illustration with your own
   drawing/photo, place e.g. "delivery.png" in a `public/art/` folder and
   render `<img src={`/art/${artKey}.png`} ... />` here!
   ============================================================================ */
import React from 'react';

export function BrandGlobeEmblem({ size = 44 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      {/* Offset Risograph Pink & Ochre Sunburst */}
      <circle cx="34" cy="34" r="24" fill="#E8A598" />
      <circle cx="30" cy="30" r="22" fill="#D89A3C" stroke="#1E2B22" strokeWidth="2.5" />
      {/* Botanical Leaves & Earth Contours */}
      <path
        d="M16 28C22 22 30 24 34 30C38 36 44 34 48 28"
        stroke="#1E2B22"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <path
        d="M24 44C24 35 31 28 40 28C39 37 33 44 24 44Z"
        fill="#5B7A54"
        stroke="#1E2B22"
        strokeWidth="2.2"
      />
      {/* 70s Retro Daisy Sparkle */}
      <circle cx="46" cy="16" r="4" fill="#D95D39" stroke="#1E2B22" strokeWidth="2" />
    </svg>
  );
}

export function CardIllustration({ artKey = 'coffee', category = 'choice' }) {
  const accentMap = {
    choice: '#D89A3C',
    action: '#5B7A54',
    event: '#567C96',
    butterfly: '#D95D39',
  };
  const accent = accentMap[category] || '#D89A3C';

  return (
    <svg
      width="100%"
      height="86"
      viewBox="0 0 240 86"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Left Half: Consumer Culture / Receipt / Tag */}
      <rect x="14" y="12" width="84" height="62" rx="8" fill="#EFE7D4" stroke="#1E2B22" strokeWidth="2" />
      <path d="M22 24H66M22 34H54M22 44H74" stroke="#1E2B22" strokeWidth="2" strokeLinecap="round" />
      {/* Mini Barcode */}
      <path
        d="M22 56V66M26 56V66M31 56V66M34 56V66M39 56V66M44 56V66M47 56V66"
        stroke="#1E2B22"
        strokeWidth="1.8"
      />
      {/* Offset Risograph Price Tag Circle */}
      <circle cx="84" cy="24" r="14" fill={accent} opacity="0.85" />
      <circle cx="81" cy="22" r="13" fill="none" stroke="#1E2B22" strokeWidth="2" />
      <text x="75" y="26" fill="#1E2B22" fontSize="11" fontWeight="800" fontFamily="Space Mono, monospace">
        ₹?
      </text>

      {/* Center Divider Arrow / Groovy Daisy */}
      <circle cx="120" cy="43" r="11" fill="#E8A598" stroke="#1E2B22" strokeWidth="2" />
      <path d="M115 43H125M121 39L125 43L121 47" stroke="#1E2B22" strokeWidth="2" strokeLinecap="round" />

      {/* Right Half: Minimal Botanical Etching & Ecosystem */}
      <g transform="translate(142, 10)">
        {/* Offset Risograph Leaf Wash */}
        <path
          d="M24 56C24 32 42 14 68 14C68 40 50 56 24 56Z"
          fill="#5B7A54"
          opacity="0.35"
          transform="translate(5, 4)"
        />
        {/* Crisp Ink Botanical Etching */}
        <path
          d="M22 56C22 32 40 14 66 14C66 40 48 56 22 56Z"
          fill="none"
          stroke="#1E2B22"
          strokeWidth="2.2"
        />
        <path d="M22 56L56 22" stroke="#1E2B22" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M35 43L33 31M43 35L55 37M30 48L44 49" stroke="#1E2B22" strokeWidth="1.5" strokeLinecap="round" />

        {/* Ecological Water / Root Ripples */}
        <path
          d="M10 64C24 60 36 68 50 64C62 60 72 66 82 63"
          stroke="#567C96"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        {/* Groovy 70s Mini Sun */}
        <circle cx="16" cy="18" r="7" fill="#D89A3C" stroke="#1E2B22" strokeWidth="1.8" />
        <text
          x="44"
          y="12"
          fill="#1E2B22"
          fontSize="8.5"
          fontWeight="700"
          fontFamily="Space Mono, monospace"
        >
          {artKey.toUpperCase()}
        </text>
      </g>
    </svg>
  );
}