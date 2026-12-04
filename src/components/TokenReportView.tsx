import { PButtonPure, PHeading, PIcon, PLinkPure, PText } from '@porsche-design-system/components-react';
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

function Card({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="glass rounded-[24px] p-5 flex flex-col gap-3">
      <div className="flex flex-col gap-static-xs">
        <PHeading size="medium" tag="h3">{title}</PHeading>
        {subtitle && <PText size="x-small" color="contrast-medium">{subtitle}</PText>}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="glass-inset rounded-[16px] p-3 flex flex-col gap-1">
      <PText size="x-small" color="contrast-medium" tag="span">{label}</PText>
      <PText size="medium" weight="semi-bold" tag="span">{value}</PText>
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
    <div className="flex flex-col gap-fluid-md">
      <PButtonPure icon="arrow-left" onClick={onBack} className="self-start">
        Check another token
      </PButtonPure>

      <header className="flex flex-col gap-fluid-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-static-md min-w-0">
          <TokenAvatar image={token.image} symbol={token.symbol} size="lg" />
          <div className="min-w-0">
            <PHeading size="x-large" tag="h1" ellipsis>{token.name || token.symbol}</PHeading>
            <div className="flex items-baseline gap-static-sm flex-wrap">
              <PText size="medium" weight="semi-bold" tag="span">{formatPrice(token.priceUsd)}</PText>
              {change !== null && (
                <PText size="small" color={change >= 0 ? 'notification-success' : 'notification-error'} tag="span">
                  {formatPct(change)} <span className="text-ink-soft font-normal">in 24h</span>
                </PText>
              )}
              <PText size="small" color="contrast-medium" tag="span">{token.symbol}</PText>
            </div>
          </div>
        </div>
        <div className="flex gap-static-sm flex-wrap">
          <button type="button" className="btn btn-glass btn-sm" onClick={() => void watchlist.toggle(token)} aria-pressed={watched}>
            <PIcon name={watched ? 'star-filled' : 'star'} size="x-small" aria-hidden="true" />
            {watched ? 'On watchlist' : 'Watch'}
          </button>
          <button type="button" className="btn btn-glass btn-sm" onClick={() => void share()}>
            <PIcon name={copied ? 'check' : 'share'} size="x-small" aria-hidden="true" />
            {copied ? 'Link copied' : 'Share result'}
          </button>
        </div>
      </header>

      <VerdictCard verdict={verdict} name={token.symbol || token.name} />

      <section className="flex flex-col gap-fluid-sm">
        <PHeading size="large" tag="h2">What we checked</PHeading>
        <CheckList checks={checks} />
      </section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-fluid-md items-start">
        <Card title="Price over 30 days" subtitle={report.mainPoolName ? `From its busiest trading pool, ${report.mainPoolName}` : undefined}>
          <PriceChart points={chart} />
        </Card>
        <Card title="Who holds the most" subtitle="Share of all tokens held by the 10 biggest wallets">
          <HolderBars holders={topHolders} />
        </Card>
      </div>

      <Card title="Key numbers">
        <div className="grid grid-cols-2 md:grid-cols-3 gap-static-sm">
          <Stat label="Total value of all tokens" value={formatUsd(token.marketCapUsd)} />
          <Stat label="Money available for trading" value={formatUsd(token.liquidityUsd)} />
          <Stat label="Traded in the last day" value={formatUsd(token.volume24hUsd)} />
          <Stat label="Number of holders" value={token.holderCount !== null ? token.holderCount.toLocaleString('en-US') : '–'} />
          <Stat label="Buys / sells today" value={activity.buys !== null && activity.sells !== null ? `${activity.buys.toLocaleString('en-US')} / ${activity.sells.toLocaleString('en-US')}` : '–'} />
          <Stat label="Change this week" value={formatPct(token.change7d)} />
        </div>
        <div className="flex gap-fluid-sm flex-wrap">
          {token.coingeckoId && (
            <PLinkPure href={`https://www.coingecko.com/en/coins/${encodeURIComponent(token.coingeckoId)}`} target="_blank" rel="noopener noreferrer" icon="external" size="small">
              View on CoinGecko
            </PLinkPure>
          )}
          <PLinkPure href={`https://www.geckoterminal.com/solana/tokens/${token.address}`} target="_blank" rel="noopener noreferrer" icon="external" size="small">
            View on GeckoTerminal
          </PLinkPure>
          {token.website?.startsWith('https://') && (
            <PLinkPure href={token.website} target="_blank" rel="noopener noreferrer" icon="external" size="small">
              Project website
            </PLinkPure>
          )}
        </div>
      </Card>

      <div className="flex flex-col gap-static-xs">
        <PText size="x-small" color="contrast-medium">
          Checked {timeAgo(report.checkedAt)}. This is general information, not financial advice.
        </PText>
        <Attribution />
      </div>
    </div>
  );
}
