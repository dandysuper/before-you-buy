import { useCallback, useEffect, useState } from 'react';
import { fetchPortfolio, type Portfolio, type PortfolioHolding } from '../lib/api';
import { formatAmount, formatPct, formatUsd, shortAddress } from '../lib/format';
import { useSavedWallets, type SavedWallet } from '../lib/useSavedWallets';
import { levelMeta } from '../lib/verdict';
import Attribution from './Attribution';
import TokenAvatar from './TokenAvatar';
import WalletConnectPanel from './WalletConnectPanel';

const WSOL = 'So11111111111111111111111111111111111111112';

function changeClass(n: number | null | undefined) {
  if (n === null || n === undefined || Math.abs(n) < 0.05) return 'text-ink-soft';
  return n > 0 ? 'text-glass-ok' : 'text-glass-bad';
}

function TrashIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function RefreshIcon({ spinning }: { spinning: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true" className={spinning ? 'animate-spin' : ''}>
      <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function WalletView({ onOpenToken }: { onOpenToken: (address: string) => void }) {
  const saved = useSavedWallets();
  const [adding, setAdding] = useState(false);
  const selected = saved.selected;
  const current = saved.wallets.find((w) => w.address === selected) ?? null;

  const handleRemove = useCallback(
    (address: string) => {
      if (saved.wallets.length <= 1) setAdding(false);
      saved.remove(address);
    },
    [saved],
  );

  if (saved.wallets.length === 0) {
    return (
      <div className="flex flex-col gap-5 max-w-[720px] mx-auto">
        <header className="flex flex-col gap-2 px-1">
          <p className="text-[13px] font-semibold uppercase tracking-wide text-glass-primary-deep">Wallet tracker</p>
          <h1 className="text-[30px] leading-tight font-bold text-ink">Keep an eye on your wallets</h1>
          <p className="text-[16px] leading-relaxed text-ink-soft">
            See your SOL and every token you hold, what they are worth in dollars, how they moved today, and whether any of them look risky.
          </p>
        </header>
        <WalletConnectPanel onAdded={() => setAdding(false)} />
        <Attribution className="px-1" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 max-w-[760px] mx-auto">
      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <p className="text-[13px] font-semibold uppercase tracking-wide text-glass-primary-deep">Wallet tracker</p>
          <h1 className="text-[28px] leading-tight font-bold text-ink">Your wallets</h1>
        </div>
        <button type="button" className="btn btn-glass btn-sm" onClick={() => setAdding((a) => !a)} aria-expanded={adding}>
          {adding ? 'Close' : '+ Add wallet'}
        </button>
      </header>

      <WalletChips wallets={saved.wallets} selected={selected} onSelect={saved.select} />

      {adding && <WalletConnectPanel compact onAdded={() => setAdding(false)} />}

      {current && (
        <PortfolioCard
          key={current.address}
          wallet={current}
          onRemove={() => handleRemove(current.address)}
          onOpenToken={onOpenToken}
        />
      )}
    </div>
  );
}

function WalletChips({ wallets, selected, onSelect }: { wallets: SavedWallet[]; selected: string | null; onSelect: (a: string) => void }) {
  return (
    <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 py-1" role="tablist" aria-label="Saved wallets">
      {wallets.map((w) => {
        const active = w.address === selected;
        return (
          <button
            key={w.address}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(w.address)}
            className="chip shrink-0 flex-col !items-start !gap-0 !py-2 !rounded-[18px] min-w-[132px]"
          >
            <span className="text-[14px] font-semibold truncate max-w-[160px]">{w.label}</span>
            <span className="text-[12px] font-medium opacity-80">{shortAddress(w.address)}</span>
          </button>
        );
      })}
    </div>
  );
}

interface CardProps {
  wallet: SavedWallet;
  onRemove: () => void;
  onOpenToken: (address: string) => void;
}

function PortfolioCard({ wallet, onRemove, onOpenToken }: CardProps) {
  const [data, setData] = useState<Portfolio | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [settledKey, setSettledKey] = useState(-1);
  const [confirmRemove, setConfirmRemove] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchPortfolio(wallet.address)
      .then((p) => {
        if (!alive) return;
        if (p.owner === wallet.address) setData(p);
        setError(null);
        setSettledKey(reloadKey);
      })
      .catch((e: unknown) => {
        if (!alive) return;
        setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
        setSettledKey(reloadKey);
      });
    return () => {
      alive = false;
    };
  }, [wallet.address, reloadKey]);

  const loading = settledKey !== reloadKey;
  const showError = settledKey === reloadKey ? error : null;
  const onRefresh = useCallback(() => setReloadKey((k) => k + 1), []);
  const changeUsd = data?.change24hUsd ?? null;
  const displayChangeUsd = changeUsd !== null && Math.abs(changeUsd) < 0.005 ? 0 : changeUsd;

  return (
    <div className="flex flex-col gap-4 rise-in">
      <section className="glass-elevated rounded-[28px] p-5 flex flex-col gap-4 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="absolute -top-16 -right-10 w-56 h-56 rounded-full opacity-70 blur-2xl"
          style={{ background: 'radial-gradient(circle, rgba(96,165,250,.55), rgba(167,139,250,.25) 60%, transparent 75%)' }}
        />
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-ink-soft truncate">
              {wallet.label} · {shortAddress(wallet.address)}
              {wallet.via === 'connected' && ' · connected'}
            </p>
            <p className="text-[13px] text-ink-soft mt-3">Total value</p>
            {data ? (
              <p className="text-[36px] leading-tight font-bold tracking-tight text-ink">{formatUsd(data.totalUsd)}</p>
            ) : loading ? (
              <div className="skeleton h-10 w-44 rounded-xl mt-1" />
            ) : (
              <p className="text-[36px] leading-tight font-bold tracking-tight text-ink-soft">–</p>
            )}
            {data && displayChangeUsd !== null && (
              <p className={`text-[15px] font-semibold ${changeClass(data.change24hPct ?? displayChangeUsd)}`}>
                {displayChangeUsd >= 0 ? '+' : '−'}
                {formatUsd(Math.abs(displayChangeUsd))} ({formatPct(data.change24hPct)}) today
              </p>
            )}
          </div>
          <div className="relative flex gap-1">
            <button type="button" className="icon-btn glass-inset" onClick={onRefresh} aria-label="Refresh this wallet" disabled={loading}>
              <RefreshIcon spinning={loading} />
            </button>
            <button
              type="button"
              className="icon-btn glass-inset"
              onClick={() => setConfirmRemove(true)}
              aria-label={`Remove ${wallet.label} from your tracker`}
            >
              <TrashIcon />
            </button>
          </div>
        </div>

        {confirmRemove && (
          <div className="relative glass-inset rounded-[16px] p-3 flex items-center justify-between gap-3 flex-wrap">
            <p className="text-[14px] text-ink">Remove this wallet from your tracker?</p>
            <div className="flex gap-2">
              <button type="button" className="btn btn-glass btn-sm" onClick={() => setConfirmRemove(false)}>Keep</button>
              <button type="button" className="btn btn-sm bg-glass-bad text-white" onClick={onRemove}>Remove</button>
            </div>
          </div>
        )}

        <div className="relative grid grid-cols-2 gap-2">
          <div className="glass-inset rounded-[18px] p-3 flex items-center gap-3">
            <TokenAvatar image={data?.holdings.find((h) => h.address === WSOL)?.image ?? null} symbol="SOL" />
            <div className="min-w-0">
              <p className="text-[12px] text-ink-soft">SOL balance</p>
              {data ? (
                <p className="text-[16px] font-semibold text-ink truncate">{formatAmount(data.sol.amount)} SOL</p>
              ) : loading ? (
                <div className="skeleton h-5 w-20 rounded-md mt-1" />
              ) : (
                <p className="text-[16px] font-semibold text-ink-soft">–</p>
              )}
              {data && <p className="text-[12px] text-ink-soft truncate">{formatUsd(data.sol.valueUsd)}</p>}
            </div>
          </div>
          <div className="glass-inset rounded-[18px] p-3">
            <p className="text-[12px] text-ink-soft">Tokens with a price</p>
            {data ? (
              <p className="text-[16px] font-semibold text-ink">{data.totalHoldings}</p>
            ) : loading ? (
              <div className="skeleton h-5 w-10 rounded-md mt-1" />
            ) : (
              <p className="text-[16px] font-semibold text-ink-soft">–</p>
            )}
            {data && (
              <p className={`text-[12px] ${data.needLook ? 'text-glass-warn font-semibold' : 'text-glass-ok font-semibold'}`}>
                {data.needLook ? `${data.needLook} ${data.needLook === 1 ? 'needs' : 'need'} a closer look` : 'No warning signs'}
              </p>
            )}
          </div>
        </div>
        <Attribution className="relative" />
      </section>

      {showError && (
        <div role="alert" className="glass rounded-[20px] p-4 flex flex-col gap-2">
          <p className="text-[15px] font-semibold text-glass-bad">
            {data ? 'Could not refresh this wallet' : 'We could not load this wallet'}
          </p>
          <p className="text-[14px] text-ink-soft">{showError}</p>
          <button type="button" className="btn btn-glass btn-sm self-start" onClick={onRefresh}>Try again</button>
        </div>
      )}

      {!data && loading && (
        <div className="flex flex-col gap-2" aria-label="Loading holdings">
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-[72px] rounded-[20px]" />)}
        </div>
      )}

      {data && <HoldingsList data={data} onOpenToken={onOpenToken} />}
    </div>
  );
}

function HoldingsList({ data, onOpenToken }: { data: Portfolio; onOpenToken: (a: string) => void }) {
  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-[20px] font-semibold text-ink">Holdings</h2>
        <span className="text-[12px] text-ink-soft">
          {data.holdingsSource === 'solana-rpc' ? 'Balances read from Solana' : 'Balances via CoinGecko'}
        </span>
      </div>
      {data.holdings.length === 0 ? (
        <p className="glass rounded-[20px] p-4 text-[15px] text-ink-soft">This wallet has no SOL or tokens with a price right now.</p>
      ) : (
        <ul className="glass rounded-[24px] p-2 flex flex-col" aria-label="Holdings">
          {data.holdings.map((h, i) => (
            <li key={h.address} className={i > 0 ? 'border-t border-slate-900/[0.06]' : ''}>
              <HoldingRow h={h} onOpen={() => onOpenToken(h.address)} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-col gap-1 px-1 pt-1">
        {data.totalHoldings > data.holdings.length && (
          <p className="text-[12px] text-ink-soft">
            Showing the top {data.holdings.length} of {data.totalHoldings.toLocaleString('en-US')} priced holdings.
          </p>
        )}
        {data.unpricedTokenCount > 0 && (
          <p className="text-[12px] text-ink-soft">
            {data.unpricedTokenCount.toLocaleString('en-US')} other token{data.unpricedTokenCount === 1 ? '' : 's'} in this wallet{' '}
            {data.unpricedTokenCount === 1 ? 'has' : 'have'} no CoinGecko price (often spam or brand-new tokens), so {data.unpricedTokenCount === 1 ? 'it is' : 'they are'} not counted.
          </p>
        )}
        <p className="text-[12px] text-ink-soft">
          Quick verdicts use price, trading money and creator powers. Tap a token for the full check. Not financial advice.
        </p>
        <Attribution />
      </div>
    </section>
  );
}

function HoldingRow({ h, onOpen }: { h: PortfolioHolding; onOpen: () => void }) {
  const v = h.verdict;
  const m = v ? levelMeta[v.level] : null;
  const tone =
    v?.level === 'ok' ? 'bg-emerald-500/15 text-glass-ok' : v?.level === 'careful' ? 'bg-amber-400/25 text-glass-warn' : 'bg-red-500/15 text-glass-bad';
  return (
    <button
      type="button"
      onClick={onOpen}
      className="pressable w-full text-left rounded-[18px] px-3 py-3 flex items-center gap-3 cursor-pointer hover:bg-white/50 focus-visible:outline-3 focus-visible:outline-glass-primary/60"
      aria-label={`${h.name || h.symbol}, ${formatAmount(h.amount)} ${h.symbol}, worth ${formatUsd(h.valueUsd)}${m ? `, ${m.label}` : ''}. Open full check`}
    >
      <TokenAvatar image={h.image} symbol={h.symbol} />
      <span className="min-w-0 flex-1 grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-0.5 items-baseline">
        <span className="text-[15px] font-semibold text-ink truncate">{h.name || h.symbol || shortAddress(h.address)}</span>
        <span className="text-[15px] font-semibold text-ink text-right whitespace-nowrap">{formatUsd(h.valueUsd)}</span>
        <span className="text-[13px] text-ink-soft truncate">
          {formatAmount(h.amount)} {h.symbol}
        </span>
        <span className={`text-[12px] font-medium text-right whitespace-nowrap ${changeClass(h.change24h)}`}>
          {h.change24h !== null ? `${formatPct(h.change24h)} today` : '–'}
        </span>
      </span>
      <span className="shrink-0 flex flex-col items-end gap-1 w-[84px]">
        {m ? (
          <span className={`text-[11px] font-semibold px-2 py-1 rounded-full whitespace-nowrap ${tone}`}>{m.label}</span>
        ) : (
          <span className="text-[11px] font-semibold px-2 py-1 rounded-full bg-slate-500/10 text-ink-soft whitespace-nowrap">Check it</span>
        )}
      </span>
    </button>
  );
}
