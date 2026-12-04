import { useEffect, useState } from 'react';
import { fetchRecentChecks, type RecentCheck } from '../lib/api';
import { timeAgo } from '../lib/format';
import { levelMeta } from '../lib/verdict';
import Attribution from './Attribution';
import TokenAvatar from './TokenAvatar';
import VerdictTag from './VerdictTag';

export default function RecentFeed({ onPick, refreshKey }: { onPick: (address: string) => void; refreshKey: number }) {
  const [items, setItems] = useState<RecentCheck[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    fetchRecentChecks()
      .then((d) => alive && (setItems(d), setError(null)))
      .catch((e: Error) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [refreshKey]);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-[22px] leading-snug font-semibold tracking-tight text-ink px-1">Recently checked by others</h2>
      {error && (
        <p role="alert" className="glass rounded-[20px] p-4 text-[14px] font-medium text-glass-bad">
          {error}
        </p>
      )}
      {!items && !error && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" aria-label="Loading recent checks">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-[68px] rounded-[20px]" />
          ))}
        </div>
      )}
      {items && items.length === 0 && (
        <p className="glass rounded-[20px] p-4 text-[15px] text-ink-soft">No checks yet. Be the first to check a token.</p>
      )}
      {items && items.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {items.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPick(r.token_address)}
                className="pressable w-full min-h-[64px] text-left glass rounded-[20px] px-4 py-3 flex items-center gap-3 cursor-pointer hover:bg-white/80"
                aria-label={`${r.name} – ${levelMeta[r.verdict].label}. Check again`}
              >
                <TokenAvatar image={r.image_url} symbol={r.symbol} />
                <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold text-ink truncate">{r.name || r.symbol}</span>
                  <span className="text-[13px] text-ink-soft">{timeAgo(r.created_at)}</span>
                </span>
                <VerdictTag level={r.verdict} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {items && items.length > 0 && <Attribution className="px-1" />}
    </section>
  );
}
