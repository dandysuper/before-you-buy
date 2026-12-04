import type { TokenReport } from '../lib/api';
import { shortAddress } from '../lib/format';

export default function HolderBars({ holders }: { holders: TokenReport['topHolders'] }) {
  const list = holders.filter((h) => h.percentage !== null).slice(0, 10);
  if (!list.length) {
    return (
      <p className="glass-inset rounded-[16px] p-4 text-[14px] leading-relaxed text-ink-soft">
        Holder details aren't available for this token.
      </p>
    );
  }
  const max = Math.max(...list.map((h) => h.percentage ?? 0), 1);
  return (
    <ol className="flex flex-col gap-3">
      {list.map((h, i) => {
        const pct = h.percentage ?? 0;
        return (
          <li key={h.address || i} className="flex items-center gap-3">
            <span className="w-7 shrink-0 text-[12px] font-semibold text-ink-soft tabular-nums">
              #{h.rank ?? i + 1}
            </span>
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <div className="flex justify-between items-baseline gap-2">
                <span className="text-[13px] font-medium text-ink truncate">
                  {h.label ?? shortAddress(h.address)}
                </span>
                <span className="text-[13px] font-semibold text-ink tabular-nums shrink-0">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-blue-400 to-glass-primary"
                  style={{ width: `${Math.max(3, (pct / max) * 100)}%` }}
                />
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
