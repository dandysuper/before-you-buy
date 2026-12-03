import { PButton, PButtonPure, PHeading, PInlineNotification, PInputSearch, PText } from '@porsche-design-system/components-react';
import { useState } from 'react';
import { scanWallet, type WalletReport } from '../lib/api';
import { formatAmount, formatPct, formatPrice, formatUsd, SOLANA_ADDRESS_RE, shortAddress } from '../lib/format';
import { isNativeApp } from '../lib/native';
import { connectWallet, disconnectWallet, type WalletName } from '../lib/wallet';
import Attribution from './Attribution';
import TokenAvatar from './TokenAvatar';
import VerdictTag from './VerdictTag';

export default function WalletView({ onOpenToken }: { onOpenToken: (address: string) => void }) {
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [connected, setConnected] = useState<WalletName | null>(null);
  const [connecting, setConnecting] = useState<WalletName | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<WalletReport | null>(null);

  const scan = async (address: string) => {
    setLoading(true);
    setError(null);
    try {
      setReport(await scanWallet(address));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const connect = async (name: WalletName) => {
    setConnecting(name);
    setError(null);
    try {
      const key = await connectWallet(name);
      setConnected(name);
      setValue(key);
      await scan(key);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setConnecting(null);
    }
  };

  const reset = async () => {
    if (connected) await disconnectWallet(connected);
    setConnected(null);
    setReport(null);
    setValue('');
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = value.trim();
    if (!SOLANA_ADDRESS_RE.test(addr)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    void scan(addr);
  };

  return (
    <div className="flex flex-col gap-fluid-md">
      <div className="flex flex-col gap-fluid-sm max-w-[720px]">
        <PHeading size="xx-large" tag="h1">Check everything in your wallet</PHeading>
        <PText size="medium" color="contrast-high">
          See every token you hold, what it is worth and whether any of them show warning signs. We only read your public address, we can never move your money.
        </PText>
      </div>

      {!report && (
        <section className="bg-surface rounded-lg p-fluid-md flex flex-col gap-fluid-sm">
          <PText size="small" weight="semi-bold">{isNativeApp ? 'Paste your wallet address' : 'Connect a wallet'}</PText>
          {isNativeApp ? (
            <PText size="x-small" color="contrast-medium">
              Open Phantom or Solflare, tap your address to copy it, then paste it here. We only read it, we can never move your money.
            </PText>
          ) : (
            <>
              <div className="flex gap-static-sm flex-wrap">
                <PButton icon="card" loading={connecting === 'Phantom'} disabled={!!connecting || loading} onClick={() => void connect('Phantom')}>
                  Connect Phantom
                </PButton>
                <PButton variant="secondary" icon="card" loading={connecting === 'Solflare'} disabled={!!connecting || loading} onClick={() => void connect('Solflare')}>
                  Connect Solflare
                </PButton>
              </div>
              <PText size="x-small" color="contrast-medium">Or paste any wallet address to look it up</PText>
            </>
          )}
          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-static-sm sm:items-start" noValidate>
            <PInputSearch
              className="flex-1"
              name="wallet"
              label="Wallet address"
              hideLabel
              placeholder="Paste a Solana wallet address"
              value={value}
              clear
              state={invalid ? 'error' : 'none'}
              message={invalid ? 'That does not look like a Solana wallet address.' : ''}
              onInput={(e) => {
                setValue((e.target as HTMLInputElement).value);
                if (invalid) setInvalid(false);
              }}
            />
            <PButton type="submit" variant="secondary" loading={loading && !connecting} icon="search">Look it up</PButton>
          </form>
        </section>
      )}

      {error && (
        <PInlineNotification state="error" heading="That did not work" description={error} dismissButton={false} />
      )}

      {loading && !report && (
        <div className="flex flex-col gap-static-sm" aria-label="Loading your wallet">
          <div className="skeleton h-[120px] rounded-lg" />
          {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-static-2xl rounded-lg" />)}
        </div>
      )}

      {report && <WalletResult report={report} connected={connected} onReset={() => void reset()} onOpenToken={onOpenToken} />}
    </div>
  );
}

interface ResultProps {
  report: WalletReport;
  connected: WalletName | null;
  onReset: () => void;
  onOpenToken: (address: string) => void;
}

function WalletResult({ report, connected, onReset, onOpenToken }: ResultProps) {
  const pnl = report.unrealizedPnlUsd;
  const clean = report.needLook === 0;
  return (
    <div className="flex flex-col gap-fluid-md">
      <div className="flex items-center justify-between gap-static-sm flex-wrap">
        <PText size="small" color="contrast-high">
          {connected ? `Connected with ${connected}` : 'Wallet'} · {shortAddress(report.owner)}
        </PText>
        <PButtonPure icon="refresh" onClick={onReset}>Check a different wallet</PButtonPure>
      </div>

      <section className={`${clean ? 'bg-success-soft' : 'bg-warning-soft'} rounded-lg p-fluid-md grid grid-cols-1 sm:grid-cols-3 gap-fluid-sm`}>
        <div className="flex flex-col gap-static-xs sm:col-span-3">
          <PHeading size="large" tag="h2">
            {clean
              ? 'Nothing here needs a closer look'
              : `${report.needLook} of ${report.holdings.length} tokens need a closer look`}
          </PHeading>
          <PText size="small" color="contrast-high">
            {clean ? 'None of your tokens show major warning signs right now.' : 'Open a token below to see exactly why.'}
          </PText>
        </div>
        <Figure label="Total value" value={formatUsd(report.totalUsd)} />
        <Figure label="Different tokens" value={report.totalHoldings.toLocaleString('en-US')} />
        <Figure label="Gain or loss if sold now" value={!pnl ? '–' : `${pnl >= 0 ? '+' : '−'}${formatUsd(Math.abs(pnl))}`} />
      </section>

      {report.holdings.length === 0 ? (
        <PText size="medium" color="contrast-medium">This wallet has no Solana tokens with a value right now.</PText>
      ) : (
        <ul className="flex flex-col gap-static-sm" aria-label="Your tokens">
          {report.holdings.map((h) => (
            <li key={h.address}>
              <button
                type="button"
                onClick={() => onOpenToken(h.address)}
                className="w-full text-left bg-canvas border border-contrast-low rounded-lg p-static-md grid grid-cols-[auto_1fr_auto] sm:grid-cols-[auto_2fr_1fr_1fr_auto] items-center gap-static-md cursor-pointer transition-colors hover:bg-surface focus-visible:outline-2 focus-visible:outline-focus"
                aria-label={`${h.name}, worth ${formatUsd(h.valueUsd)}. Open full check`}
              >
                <TokenAvatar image={h.image} symbol={h.symbol} />
                <span className="min-w-0 flex flex-col">
                  <PText size="small" weight="semi-bold" tag="span" ellipsis>{h.name || h.symbol}</PText>
                  <PText size="x-small" color="contrast-medium" tag="span" ellipsis>
                    {formatAmount(h.amount)} {h.symbol} · {formatPrice(h.priceUsd)}
                  </PText>
                </span>
                <span className="hidden sm:flex flex-col">
                  <PText size="small" weight="semi-bold" tag="span">{formatUsd(h.valueUsd)}</PText>
                  <PText size="x-small" color="contrast-medium" tag="span">Value</PText>
                </span>
                <span className="hidden sm:flex flex-col">
                  <PText size="small" tag="span" color={h.change24h === null || Math.abs(h.change24h) < 0.05 ? 'contrast-medium' : h.change24h > 0 ? 'notification-success' : 'notification-error'}>
                    {formatPct(h.change24h)}
                  </PText>
                  <PText size="x-small" color="contrast-medium" tag="span">Today</PText>
                </span>
                <VerdictTag level={h.verdict.level} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-static-xs">
        <PText size="x-small" color="contrast-medium">
          Quick verdicts are based on price, trading money and recent moves. Open a token for the full check. Not financial advice.
        </PText>
        <Attribution />
      </div>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-canvas rounded-md p-static-md flex flex-col gap-static-xs">
      <PText size="x-small" color="contrast-medium" tag="span">{label}</PText>
      <PText size="large" weight="semi-bold" tag="span">{value}</PText>
    </div>
  );
}
