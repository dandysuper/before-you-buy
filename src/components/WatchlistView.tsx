import { timeAgo } from '../lib/format';
import type { Watchlist } from '../lib/useWatchlist';
import TokenAvatar from './TokenAvatar';

interface Props {
  watchlist: Watchlist;
  onOpenToken: (address: string) => void;
  onGoHome: () => void;
}

function SearchIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2" />
      <path d="M15.5 15.5 20 20" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StarBadgeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.87l-5.24 2.76 1-5.84-4.24-4.13 5.86-.85L12 3.5Z"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function WatchlistView({ watchlist, onOpenToken, onGoHome }: Props) {
  const { items, loading, error } = watchlist;
  return (
    <div className="flex flex-col gap-5 max-w-[760px] mx-auto">
      <header className="flex flex-col gap-2 px-1">
        <p className="text-[13px] font-semibold uppercase tracking-wide text-glass-primary-deep">Watchlist</p>
        <h1 className="text-[30px] leading-tight font-bold tracking-tight text-ink">Your watchlist</h1>
        <p className="text-[16px] leading-relaxed text-ink-soft">
          Tokens you are keeping an eye on. Open one to run a fresh check with today's data. Your list is saved on this device.
        </p>
      </header>

      {error && (
        <p role="alert" className="glass rounded-[20px] p-4 text-[14px] font-medium text-glass-bad">
          {error}
        </p>
      )}

      {loading && (
        <div className="flex flex-col gap-3" aria-label="Loading watchlist">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton h-[72px] rounded-[20px]" />
          ))}
        </div>
      )}

      {!loading && items.length === 0 && (
        <section className="glass-elevated rounded-[24px] p-6 flex flex-col gap-3 items-start rise-in">
          <span className="w-11 h-11 rounded-[15px] glass-inset text-glass-primary-deep flex items-center justify-center">
            <StarBadgeIcon />
          </span>
          <h2 className="text-[20px] font-semibold text-ink">Nothing saved yet</h2>
          <p className="text-[15px] leading-relaxed text-ink-soft">
            After you check a token, tap Watch to keep it here for quick re-checks.
          </p>
          <button type="button" className="btn btn-primary mt-1" onClick={onGoHome}>
            <SearchIcon />
            Check a token
          </button>
        </section>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-3" aria-label="Watched tokens">
          {items.map((w) => (
            <li key={w.token_address} className="glass rounded-[20px] p-3 sm:p-3.5 flex items-center gap-2.5 sm:gap-3 rise-in">
              <TokenAvatar image={w.image_url} symbol={w.symbol} />
              <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="text-[15px] font-semibold text-ink truncate">{w.name || w.symbol}</span>
                <span className="text-[13px] text-ink-soft truncate">
                  {w.symbol} · added {timeAgo(w.created_at)}
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  className="btn btn-glass btn-sm !px-3 !gap-1.5"
                  onClick={() => onOpenToken(w.token_address)}
                >
                  <SearchIcon />
                  Check now
                </button>
                <button
                  type="button"
                  className="icon-btn glass-inset hover:text-glass-bad"
                  aria-label={`Remove ${w.symbol || w.name}`}
                  onClick={() => void watchlist.toggle({ address: w.token_address, name: w.name, symbol: w.symbol, image: w.image_url })}
                >
                  <TrashIcon />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
