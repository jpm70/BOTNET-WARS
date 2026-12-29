import type { SVGProps } from 'react';

const poly = (n: number, r: number, turn = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((i / n) * 360 + turn - 90) * (Math.PI / 180);
    return `${(r * Math.cos(a)).toFixed(1)},${(r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

/** Cada color lleva su forma, para distinguir facciones sin depender del color */
export function FactionShape({ colorId, r, ...rest }: { colorId?: string; r: number } & Omit<SVGProps<SVGElement>, 'ref' | 'r'>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const p = rest as any;
  switch (colorId) {
    case 'blue':
      return <rect x={-r * 0.92} y={-r * 0.92} width={r * 1.84} height={r * 1.84} rx={r * 0.2} {...p} />;
    case 'green':
      return <polygon points={poly(4, r * 1.28)} strokeLinejoin="round" {...p} />;
    case 'amber':
      return <polygon points={poly(6, r * 1.14)} strokeLinejoin="round" {...p} />;
    case 'purple':
      return <polygon points={poly(5, r * 1.2)} strokeLinejoin="round" {...p} />;
    case 'cyan':
      return <rect x={-r * 1.3} y={-r * 0.8} width={r * 2.6} height={r * 1.6} rx={r * 0.8} {...p} />;
    default:
      return <circle r={r} {...p} />;
  }
}

export function FactionBadge({ colorId, color, size = 14 }: { colorId: string; color: string; size?: number }) {
  return (
    <svg viewBox="-14 -14 28 28" width={size} height={size} className="shrink-0" aria-hidden="true">
      <FactionShape colorId={colorId} r={10} fill={color} />
    </svg>
  );
}
