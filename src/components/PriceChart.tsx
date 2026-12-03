import { useId, useMemo } from 'react';
import { PText } from '@porsche-design-system/components-react';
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
      (i / (points.length - 1)) * W,
      H - 8 - ((p.price - min) / span) * (H - 16),
    ]);
    const line = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
    return { line, area: `${line} L${W},${H} L0,${H} Z`, min, max, up: prices[prices.length - 1] >= prices[0] };
  }, [points]);

  if (!shape) {
    return (
      <PText size="small" color="contrast-medium">
        Not enough price history to draw a chart yet.
      </PText>
    );
  }

  const first = new Date(points[0].t);
  const last = new Date(points[points.length - 1].t);
  const fmt = (d: Date) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

  return (
    <figure className={shape.up ? 'text-success' : 'text-error'}>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" role="img" aria-label={`Price over the last ${points.length} days, from ${formatPrice(points[0].price)} to ${formatPrice(points[points.length - 1].price)}`}>
        <defs>
          <linearGradient id={gradId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.18" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={shape.area} fill={`url(#${gradId})`} />
        <path d={shape.line} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <figcaption className="flex justify-between mt-static-xs">
        <PText size="x-small" color="contrast-medium" tag="span">{fmt(first)}</PText>
        <PText size="x-small" color="contrast-medium" tag="span">
          Low {formatPrice(shape.min)} · High {formatPrice(shape.max)}
        </PText>
        <PText size="x-small" color="contrast-medium" tag="span">{fmt(last)}</PText>
      </figcaption>
    </figure>
  );
}
