import { PHeading, PText } from '@porsche-design-system/components-react';
import { useEffect, useState } from 'react';
import { fetchRecentChecks, type RecentCheck } from '../lib/api';
import { timeAgo } from '../lib/format';
import { levelMeta } from '../lib/verdict';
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
    <section className="flex flex-col gap-fluid-sm">
      <PHeading size="large" tag="h2">Recently checked by others</PHeading>
      {error && <PText size="small" color="notification-error">{error}</PText>}
      {!items && !error && (
        <div className="flex flex-col gap-static-sm">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-static-2xl rounded-lg" />
          ))}
        </div>
      )}
      {items && items.length === 0 && (
        <PText size="small" color="contrast-medium">No checks yet. Be the first to check a token.</PText>
      )}
      {items && items.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-static-sm">
          {items.map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => onPick(r.token_address)}
                className="w-full text-left bg-canvas border border-contrast-low rounded-lg p-static-md flex items-center gap-static-md cursor-pointer transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
                aria-label={`${r.name} – ${levelMeta[r.verdict].label}. Check again`}
              >
                <TokenAvatar image={r.image_url} symbol={r.symbol} />
                <span className="flex-1 min-w-0 flex flex-col">
                  <PText size="small" weight="semi-bold" tag="span" ellipsis>{r.name || r.symbol}</PText>
                  <PText size="x-small" color="contrast-medium" tag="span">{timeAgo(r.created_at)}</PText>
                </span>
                <VerdictTag level={r.verdict} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
