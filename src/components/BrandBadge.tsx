import React from 'react';
import { BRAND_BADGES } from '../data/carsCatalog';

interface BrandBadgeProps {
  brand: string;
  size?: number;
}

export const BrandBadge: React.FC<BrandBadgeProps> = ({ brand, size = 34 }) => {
  const style = BRAND_BADGES[brand] ?? {
    bg: '#1e293b',
    fg: '#ffffff',
    border: '#94a3b8',
    shape: 'circle' as const,
    monogram: brand.slice(0, 2).toUpperCase(),
  };

  const renderShape = () => {
    switch (style.shape) {
      case 'shield':
        return (
          <path
            d="M12 4 H52 V30 C52 46 32 58 32 58 C32 58 12 46 12 30 Z"
            fill={style.bg}
            stroke={style.border}
            strokeWidth="4"
          />
        );
      case 'oval':
        return (
          <ellipse
            cx="32"
            cy="32"
            rx="27"
            ry="19"
            fill={style.bg}
            stroke={style.border}
            strokeWidth="4"
          />
        );
      case 'hex':
        return (
          <polygon
            points="32,5 56,18 56,46 32,59 8,46 8,18"
            fill={style.bg}
            stroke={style.border}
            strokeWidth="4"
          />
        );
      case 'rect':
        return (
          <rect
            x="6"
            y="13"
            width="52"
            height="38"
            rx="8"
            fill={style.bg}
            stroke={style.border}
            strokeWidth="4"
          />
        );
      default:
        return (
          <circle
            cx="32"
            cy="32"
            r="26"
            fill={style.bg}
            stroke={style.border}
            strokeWidth="4"
          />
        );
    }
  };

  // Extra authentic geometric detail for iconic marks (BMW quadrants, Audi 4 rings, Mercedes 3-point star)
  const renderMark = () => {
    if (brand === 'Audi') {
      return (
        <g stroke={style.fg} strokeWidth="2.8" fill="none">
          <circle cx="17" cy="32" r="6.5" />
          <circle cx="27" cy="32" r="6.5" />
          <circle cx="37" cy="32" r="6.5" />
          <circle cx="47" cy="32" r="6.5" />
        </g>
      );
    }
    if (brand === 'Mercedes-Benz') {
      return (
        <g stroke={style.fg} strokeWidth="3.2" strokeLinecap="round">
          <line x1="32" y1="11" x2="32" y2="32" />
          <line x1="32" y1="32" x2="14" y2="44" />
          <line x1="32" y1="32" x2="50" y2="44" />
        </g>
      );
    }
    if (brand === 'BMW') {
      return (
        <g>
          <path d="M32 10 A22 22 0 0 1 54 32 L32 32 Z" fill="#ffffff" />
          <path d="M10 32 A22 22 0 0 1 32 10 L32 32 Z" fill="#0284c7" />
          <path d="M32 54 A22 22 0 0 1 10 32 L32 32 Z" fill="#ffffff" />
          <path d="M54 32 A22 22 0 0 1 32 54 L32 32 Z" fill="#0284c7" />
          <circle cx="32" cy="32" r="22" fill="none" stroke="#0f172a" strokeWidth="4" />
        </g>
      );
    }
    const fontSize = style.monogram.length >= 4 ? 13 : style.monogram.length === 3 ? 16 : 21;
    return (
      <text
        x="32"
        y="33"
        textAnchor="middle"
        dominantBaseline="central"
        fill={style.fg}
        fontSize={fontSize}
        fontWeight="900"
        fontFamily="Cairo, sans-serif"
      >
        {style.monogram}
      </text>
    );
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className="shrink-0"
      aria-label={brand}
    >
      {renderShape()}
      {renderMark()}
    </svg>
  );
};
