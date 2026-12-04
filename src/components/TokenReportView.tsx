import { useState } from 'react';
import type { TokenReport } from '../lib/api';
import { formatPct, formatPrice, formatUsd, timeAgo } from '../lib/format';
import { isNativeApp, shareNatively } from '../lib/native';
import type { Watchlist } from '../lib/useWatchlist';
import { levelMeta } from '../lib/verdict';
import Attribution from './Attribution';
import CheckList from './CheckList';
import HolderBars from './HolderBars';
import PriceChart from './PriceChart';
import TokenAvatar from './TokenAvatar';
import VerdictCard from './VerdictCard';

function BackArrowIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M15 6 9 12l6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 3.5l2.62 5.31 5.86.85-4.24 4.13 1 5.84L12 16.87l-5.24 2.76 1-5.84-4.24-4.13 5.86-.85L12 3.5Z"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShareIcon({ copied }: { copied: boolean }) {
  if (copied) {
    return (
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 15V4m0 0-4 4m4-4 4 4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M14 5h5v5M19 5l-9 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 6H7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-3" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-[24px] p-5 flex flex-col gap-3.5">
      <div className="flex flex-col gap-1">
        <h3 className="text-[19px] leading-snug font-semibold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="text-[13px] leading-snug text-ink-soft">{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-inset rounded-[16px] p-3.5 flex flex-col gap-1">
      <span className="text-[12px] leading-snug font-medium text-ink-soft">{label}</span>
      <span className="text-[17px] leading-snug font-bold text-ink tabular-nums">{value}</span>
    </div>
  );
}

interface Props {
  report: TokenReport;
  watchlist: Watchlist;
  onBack: () => void;
}

export default function TokenReportView({ report, watchlist, onBack }: Props) {
  const { token, verdict, checks, chart, topHolders, activity } = report;
  const [copied, setCopied] = useState(false);
  const watched = watchlist.isWatched(token.address);
  const change = token.change24h;

  const share = async () => {
    if (isNativeApp) {
      const name = token.symbol || token.name;
      await shareNatively(
        `${name}: ${levelMeta[verdict.level].label}`,
        `Before You Buy says ${name} is "${levelMeta[verdict.level].label}" (safety score ${verdict.score}/100). ${verdict.reason}`,
        `https://www.geckoterminal.com/solana/tokens/${token.address}`,
      ).catch(() => undefined);
      return;
    }
    const url = `${window.location.origin}${window.location.pathname}?token=${token.address}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      window.prompt('Copy this link to share the result:', url);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <button
        type="button"
        onClick={onBack}
        className="btn btn-glass btn-sm self-start !rounded-full !pl-3 !pr-4"
      >
        <BackArrowIcon />
        Check another token
      </button>

      <header className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <TokenAvatar image={token.image} symbol={token.symbol} size="lg" />
          <div className="min-w-0 flex flex-col gap-0.5">
            <h1 className="text-[26px] sm:text-[32px] leading-tight font-bold tracking-tight text-ink truncate">
              {token.name || token.symbol}
            </h1>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[18px] font-semibold text-ink tabular-nums">{formatPrice(token.priceUsd)}</span>
              {change !== null && (
                <span className={`text-[14px] font-semibold tabular-nums ${change >= 0 ? 'text-glass-ok' : 'text-glass-bad'}`}>
                  {formatPct(change)} <span className="text-ink-soft font-normal">in 24h</span>
                </span>
              )}
              {token.symbol && (
                <span className="px-2 py-0.5 rounded-full glass-inset text-[12px] font-semibold text-ink-soft">
                  {token.symbol}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            className={`btn btn-glass btn-sm ${watched ? '!bg-blue-500/12 !border-blue-600/35 !text-glass-primary-deep' : ''}`}
            onClick={() => void watchlist.toggle(token)}
            aria-pressed={watched}
          >
            <StarIcon filled={watched} />
            {watched ? 'On watchlist' : 'Watch'}
          </button>
          <button
            type="button"
            className={`btn btn-glass btn-sm ${copied ? '!bg-emerald-500/12 !border-emerald-700/30 !text-glass-ok' : ''}`}
            onClick={() => void share()}
          >
            <ShareIcon copied={copied} />
            {copied ? 'Link copied' : 'Share result'}
          </button>
        </div>
      </header>

      <VerdictCard verdict={verdict} name={token.symbol || token.name} />

      <section className="flex flex-col gap-3">
        <h2 className="text-[22px] leading-snug font-semibold tracking-tight text-ink px-1">What we checked</h2>
        <CheckList checks={checks} />
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
        <Card title="Price over 30 days" subtitle={report.mainPoolName ? `From its busiest trading pool, ${report.mainPoolName}` : undefined}>
          <PriceChart points={chart} />
        </Card>
        <Card title="Who holds the most" subtitle="Share of all tokens held by the 10 biggest wallets">
          <HolderBars holders={topHolders} />
        </Card>
      </div>

      <Card title="Key numbers">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5">
          <Stat label="Total value of all tokens" value={formatUsd(token.marketCapUsd)} />
          <Stat label="Money available for trading" value={formatUsd(token.liquidityUsd)} />
          <Stat label="Traded in the last day" value={formatUsd(token.volume24hUsd)} />
          <Stat label="Number of holders" value={token.holderCount !== null ? token.holderCount.toLocaleString('en-US') : '–'} />
          <Stat
            label="Buys / sells today"
            value={activity.buys !== null && activity.sells !== null ? `${activity.buys.toLocaleString('en-US')} / ${activity.sells.toLocaleString('en-US')}` : '–'}
          />
          <Stat label="Change this week" value={formatPct(token.change7d)} />
        </div>
        <div className="flex gap-2 flex-wrap pt-1">
          {token.coingeckoId && (
            <a
              href={`https://www.coingecko.com/en/coins/${encodeURIComponent(token.coingeckoId)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-sm !rounded-full"
            >
              <ExternalIcon />
              View on CoinGecko
            </a>
          )}
          <a
            href={`https://www.geckoterminal.com/solana/tokens/${token.address}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-glass btn-sm !rounded-full"
          >
            <ExternalIcon />
            View on GeckoTerminal
          </a>
          {token.website?.startsWith('https://') && (
            <a
              href={token.website}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-glass btn-sm !rounded-full"
            >
              <ExternalIcon />
              Project website
            </a>
          )}
        </div>
      </Card>

      <div className="flex flex-col gap-1 px-1">
        <p className="text-[13px] leading-snug text-ink-soft">
          Checked {timeAgo(report.checkedAt)}. This is general information, not financial advice.
        </p>
        <Attribution />
      </div>
    </div>
  );
}
