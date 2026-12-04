import { PText } from '@porsche-design-system/components-react';
import type { TokenReport } from '../lib/api';
import { shortAddress } from '../lib/format';

export default function HolderBars({ holders }: { holders: TokenReport['topHolders'] }) {
  const list = holders.filter((h) => h.percentage !== null).slice(0, 10);
  if (!list.length) {
    return <PText size="small" color="contrast-medium">Holder details aren't available for this token.</PText>;
  }
  const max = Math.max(...list.map((h) => h.percentage ?? 0), 1);
  return (
    <ol className="flex flex-col gap-static-sm">
      {list.map((h, i) => (
        <li key={h.address || i} className="flex items-center gap-static-md">
          <PText size="x-small" color="contrast-medium" tag="span" className="w-static-lg shrink-0">
            #{h.rank ?? i + 1}
          </PText>
          <div className="flex-1 min-w-0 flex flex-col gap-static-xs">
            <div className="flex justify-between gap-static-sm">
              <PText size="x-small" color="contrast-high" tag="span" ellipsis>
                {h.label ?? shortAddress(h.address)}
              </PText>
              <PText size="x-small" weight="semi-bold" tag="span">
                {(h.percentage ?? 0).toFixed(1)}%
              </PText>
            </div>
            <div className="h-static-xs rounded-full bg-white/60 overflow-hidden">
              <div className="h-full rounded-full bg-glass-primary" style={{ width: `${((h.percentage ?? 0) / max) * 100}%` }} />
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
