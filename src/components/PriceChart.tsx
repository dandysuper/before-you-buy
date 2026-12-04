import { useId, useMemo } from 'react';
import { formatPrice } from '../lib/format';

interface Props {
  points: { t: number; price: number }[];
}

const W = 600;
const H = 180;

export default function PriceChart({ points }: Props) {
  const gradId = useId();
  const shape = useMemo(() => {
    if (points.length < 2) return null;
    const prices = points.map((p) => p.price);
    const min = Math.min(...prices);
    const max = Math.max(...prices);
    const span = max - min || max || 1;
    const xy = points.map((p, i) => [
      (i / (points.length - 1)) * (W - 12) + 6,
      H - 12 - ((p.price - min) / span) * (H - 24),
    ]);
    const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    const last = xy[xy.length - 1];
    return {
      line,
      area: `${line} L${last[0].toFixed(1)},${H} L6,${H} Z`,
      lastX: last[0],
      lastY: last[1],
      min,
      max,
      up: prices[prices.length - 1] >= prices[0],
    };
  }, [points]);

  if (!shape) {
    return (
      <p className="glass-inset rounded-[16px] p-4 text-[14px] leading-relaxed text-ink-soft">
        Not enough price history to draw a chart yet.
      </p>
    );
  }

  const first = new Date(points[0].t);
  const last = new Date(points[points.length - 1].t);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const strokeColor = shape.up ? '#16a34a' : '#dc2626';

  return (
    <figure className="flex flex-col gap-2.5">
      <div className="glass-inset rounded-[16px] p-3 overflow-hidden" style={{ color: strokeColor }}>
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full h-auto block"
          role="img"
          aria-label={`Price over the last ${points.length} days, from ${formatPrice(points[0].price)} to ${formatPrice(points[points.length - 1].price)}`}
        >
          <defs>
            <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          <line x1="6" x2={W - 6} y1={H * 0.25} y2={H * 0.25} stroke="rgba(15,23,42,0.07)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          <line x1="6" x2={W - 6} y1={H * 0.5} y2={H * 0.5} stroke="rgba(15,23,42,0.07)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          <line x1="6" x2={W - 6} y1={H * 0.75} y2={H * 0.75} stroke="rgba(15,23,42,0.07)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" />
          <path d={shape.area} fill={`url(#${gradId})`} />
          <path d={shape.line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <circle cx={shape.lastX} cy={shape.lastY} r="5" fill="currentColor" stroke="#ffffff" strokeWidth="2" />
        </svg>
      </div>
      <figcaption className="flex justify-between items-baseline gap-2 text-[13px] font-medium text-ink-soft tabular-nums">
        <span>{fmt(first)}</span>
        <span className="text-center">
          Low {formatPrice(shape.min)} · High {formatPrice(shape.max)}
        </span>
        <span>{fmt(last)}</span>
      </figcaption>
    </figure>
  );
}
