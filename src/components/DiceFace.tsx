import React from 'react';

interface DiceFaceProps {
  value: number;
  variant: 'attack' | 'defense';
  rolling?: boolean;
  won?: boolean | null;
  size?: 'sm' | 'md' | 'lg';
}

const PIP_LAYOUTS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [28, 28],
    [72, 72],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [28, 28],
    [72, 28],
    [28, 72],
    [72, 72],
  ],
  5: [
    [28, 28],
    [72, 28],
    [50, 50],
    [28, 72],
    [72, 72],
  ],
  6: [
    [30, 23],
    [70, 23],
    [30, 50],
    [70, 50],
    [30, 77],
    [70, 77],
  ],
};

export const DiceFace: React.FC<DiceFaceProps> = ({
  value,
  variant,
  rolling = false,
  won = null,
  size = 'md',
}) => {
  const safeVal = Math.max(1, Math.min(6, Math.round(value)));
  const pips = PIP_LAYOUTS[safeVal] || PIP_LAYOUTS[1];

  const dims = size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-16 h-16' : 'w-14 h-14';

  const bgFill = variant === 'attack' ? '#b91c1c' : '#1d4ed8';
  const rimStroke =
    won === true
      ? '#4ade80'
      : won === false
      ? '#475569'
      : variant === 'attack'
      ? '#f87171'
      : '#60a5fa';
  const innerFill = variant === 'attack' ? '#dc2626' : '#2563eb';

  return (
    <div
      className={`${dims} inline-flex items-center justify-center shrink-0 transition-transform duration-150 ${
        rolling ? 'animate-dice-tumble' : ''
      } ${won === false ? 'opacity-60' : 'opacity-100'}`}
      aria-label={`Dado ${variant === 'attack' ? 'atacante' : 'defensor'} valor ${safeVal}`}
    >
      <svg viewBox="0 0 100 100" className="w-full h-full drop-shadow-[0_4px_10px_rgba(0,0,0,0.55)]">
        <rect
          x="4"
          y="4"
          width="92"
          height="92"
          rx="18"
          fill={bgFill}
          stroke={rimStroke}
          strokeWidth={won === true ? '5' : '3'}
        />
        <rect x="10" y="10" width="80" height="80" rx="14" fill={innerFill} />
        <path
          d="M 18 16 L 82 16 Q 86 16 86 22 L 86 30 Q 50 18 14 30 L 14 22 Q 14 16 18 16 Z"
          fill="rgba(255,255,255,0.16)"
        />
        {pips.map(([cx, cy], idx) => (
          <circle
            key={idx}
            cx={cx}
            cy={cy}
            r="8.2"
            fill="#f8fafc"
            stroke="rgba(15,23,42,0.32)"
            strokeWidth="1.8"
          />
        ))}
      </svg>
    </div>
  );
};
