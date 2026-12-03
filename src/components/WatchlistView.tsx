import { PButton, PButtonPure, PHeading, PText } from '@porsche-design-system/components-react';
import { timeAgo } from '../lib/format';
import type { Watchlist } from '../lib/useWatchlist';
import TokenAvatar from './TokenAvatar';

interface Props {
  watchlist: Watchlist;
  onOpenToken: (address: string) => void;
  onGoHome: () => void;
}

export default function WatchlistView({ watchlist, onOpenToken, onGoHome }: Props) {
  const { items, loading, error } = watchlist;
  return (
    <div className="flex flex-col gap-fluid-md">
      <div className="flex flex-col gap-fluid-sm max-w-[720px]">
        <PHeading size="xx-large" tag="h1">Your watchlist</PHeading>
        <PText size="medium" color="contrast-high">
          Tokens you are keeping an eye on. Open one to run a fresh check with today's data. Your list is saved on this device.
        </PText>
      </div>

      {error && <PText size="small" color="notification-error">{error}</PText>}

      {loading && (
        <div className="flex flex-col gap-static-sm">
          {[0, 1, 2].map((i) => <div key={i} className="skeleton h-static-2xl rounded-lg" />)}
        </div>
      )}

      {!loading && items.length === 0 && (
        <section className="bg-surface rounded-lg p-fluid-md flex flex-col gap-fluid-sm items-start">
          <PText size="medium" weight="semi-bold">Nothing saved yet</PText>
          <PText size="small" color="contrast-high">After you check a token, tap Watch to keep it here.</PText>
          <PButton icon="search" onClick={onGoHome}>Check a token</PButton>
        </section>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-static-sm">
          {items.map((w) => (
            <li key={w.token_address} className="bg-canvas border border-contrast-low rounded-lg p-static-md flex items-center gap-static-md">
              <TokenAvatar image={w.image_url} symbol={w.symbol} />
              <span className="flex-1 min-w-0 flex flex-col">
                <PText size="small" weight="semi-bold" tag="span" ellipsis>{w.name || w.symbol}</PText>
                <PText size="x-small" color="contrast-medium" tag="span">{w.symbol} · added {timeAgo(w.created_at)}</PText>
              </span>
              <PButton variant="secondary" compact icon="search" onClick={() => onOpenToken(w.token_address)}>
                Check now
              </PButton>
              <PButtonPure
                icon="delete"
                hideLabel
                onClick={() => void watchlist.toggle({ address: w.token_address, name: w.name, symbol: w.symbol, image: w.image_url })}
              >
                Remove {w.symbol}
              </PButtonPure>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
