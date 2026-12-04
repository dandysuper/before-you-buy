import { useCallback, useState } from 'react';
import { SOLANA_ADDRESS_RE } from '../lib/format';
import { isAndroidApp } from '../lib/native';
import { useSavedWallets, type SavedWallet } from '../lib/useSavedWallets';
import { useWalletConnect, type ConnectedWalletResult } from '../lib/useWalletConnect';

interface Props {
  onAdded?: (address: string) => void;
  compact?: boolean;
}

function WalletGlyph() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="6" width="18" height="13" rx="3.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 9h18" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.5" cy="14" r="1.4" fill="currentColor" />
    </svg>
  );
}

function nextPastedLabel(existing: SavedWallet[]): string {
  const labels = new Set(existing.map((w) => w.label));
  let n = 1;
  while (labels.has(`Wallet ${n}`)) n++;
  return `Wallet ${n}`;
}

function nextConnectedLabel(existing: SavedWallet[], walletName: string | null): string {
  const base = walletName ? `My ${walletName}` : 'Connected wallet';
  const labels = new Set(existing.map((w) => w.label));
  if (!labels.has(base)) return base;
  let n = 2;
  while (labels.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}

/** Connect a Solana wallet (MWA in the APK, Wallet Standard on the web) or paste an address. */
export default function WalletConnectPanel({ onAdded, compact = false }: Props) {
  const { wallets: savedWallets, add: addSaved, select: selectSaved, full: walletsFull } = useSavedWallets();
  const [value, setValue] = useState('');
  const [inputError, setInputError] = useState<string | null>(null);

  const handleConnected = useCallback(
    ({ address, walletName }: ConnectedWalletResult) => {
      const existing = savedWallets.find((w) => w.address === address);
      addSaved({
        address,
        label: existing ? existing.label : nextConnectedLabel(savedWallets, walletName),
        via: 'connected',
        walletName: walletName ?? existing?.walletName,
      });
      onAdded?.(address);
    },
    [savedWallets, addSaved, onAdded],
  );

  const wc = useWalletConnect(handleConnected);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = value.trim();
    if (!addr) {
      setInputError('Paste a Solana public wallet address to add it.');
      return;
    }
    if (/\s/.test(addr)) {
      setInputError(
        'That looks like words, not a wallet address. Never enter your secret recovery phrase — only paste your public address (32 to 44 letters and numbers).',
      );
      return;
    }
    if (!SOLANA_ADDRESS_RE.test(addr)) {
      setInputError('That does not look like a Solana wallet address. It should be 32 to 44 letters and numbers with no spaces.');
      return;
    }
    setInputError(null);
    wc.clearError();
    const existing = savedWallets.find((w) => w.address === addr);
    if (existing) {
      selectSaved(addr);
    } else {
      addSaved({ address: addr, label: nextPastedLabel(savedWallets), via: 'pasted' });
    }
    setValue('');
    onAdded?.(addr);
  };

  const webNoWallets = !isAndroidApp && wc.options.length === 0;
  const hasMwaOption = wc.options.some((o) => o.kind === 'mwa');

  return (
    <section className={`glass rounded-[24px] p-5 flex flex-col gap-4 ${compact ? '' : 'rise-in'}`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[20px] font-semibold text-ink">
          {compact ? 'Add another wallet' : 'Connect or add a Solana wallet'}
        </h2>
        <p className="text-[14px] leading-relaxed text-ink-soft">
          {isAndroidApp
            ? 'Connect a Solana wallet app on this phone, or paste any public address. View-only: we only check your balances and never ask you to sign or send anything.'
            : 'Connect a Solana browser wallet (like Phantom or Solflare), or paste any public address. View-only: we only check your balances and never ask you to sign or send anything.'}
        </p>
      </div>

      {wc.options.length > 0 && (
        <div className="flex flex-col gap-2">
          {wc.options.map((o, i) => {
            const isConnectingThis = wc.connectingName === o.name;
            return (
              <button
                key={o.name}
                type="button"
                disabled={wc.connecting}
                onClick={() => {
                  setInputError(null);
                  wc.connectTo(o.name);
                }}
                className={`btn w-full justify-start ${i === 0 ? 'btn-primary' : 'btn-glass'}`}
              >
                {o.icon && o.kind !== 'mwa' ? (
                  <img src={o.icon} alt="" className="w-6 h-6 rounded-md" />
                ) : (
                  <WalletGlyph />
                )}
                <span className="flex-1 text-left">
                  {isConnectingThis
                    ? o.kind === 'mwa'
                      ? 'Waiting for your wallet app…'
                      : 'Waiting for approval in wallet…'
                    : o.kind === 'mwa'
                      ? o.label
                      : `Connect ${o.label}`}
                </span>
                {!o.installed && o.kind === 'extension' && (
                  <span className="text-[12px] font-medium opacity-80">Not installed</span>
                )}
              </button>
            );
          })}

          {wc.connecting && (
            <div className="glass-inset rounded-[16px] p-3 flex items-center justify-between gap-3">
              <p className="text-[13px] text-ink-soft">
                {isAndroidApp || hasMwaOption
                  ? 'Approve sharing your public address in your wallet app, then return here.'
                  : 'Approve sharing your public address in the wallet popup.'}
              </p>
              <button type="button" className="btn btn-glass btn-sm shrink-0" onClick={wc.cancelConnect}>
                Cancel
              </button>
            </div>
          )}

          <p className="text-[13px] text-ink-soft">
            {isAndroidApp || hasMwaOption
              ? 'Opens your installed Solana wallet app (such as Phantom or Solflare) so you can approve sharing your public address. No signing or transactions.'
              : 'Your wallet will only ask to share your public address — never to sign or move funds.'}
          </p>
        </div>
      )}

      {webNoWallets && (
        <p className="text-[14px] text-ink-soft glass-inset rounded-[16px] p-3">
          No Solana wallet extension found in this browser. That&apos;s okay — paste your public wallet address below (you can copy it from Phantom, Solflare, or any Solana wallet app).
        </p>
      )}

      {wc.error && (
        <div role="alert" className="text-[14px] text-glass-bad bg-white/60 rounded-[14px] p-3 flex items-start justify-between gap-3">
          <p className="flex-1">{wc.error}</p>
          <button
            type="button"
            className="text-[13px] font-semibold text-ink-soft underline shrink-0 cursor-pointer"
            onClick={wc.clearError}
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
        <label htmlFor="wallet-address" className="text-[13px] font-semibold text-ink-soft">
          {wc.options.length > 0 ? 'Or paste any public wallet address' : 'Paste a public wallet address'}
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="wallet-address"
            className="glass-input flex-1"
            placeholder="Solana public address (32–44 characters)"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            aria-invalid={inputError !== null}
            aria-describedby={inputError ? 'wallet-address-error' : 'wallet-address-hint'}
            onChange={(e) => {
              setValue(e.target.value);
              if (inputError) setInputError(null);
            }}
          />
          <button type="submit" className="btn btn-glass">
            Add wallet
          </button>
        </div>
        {inputError ? (
          <p id="wallet-address-error" role="alert" className="text-[13px] text-glass-bad">
            {inputError}
          </p>
        ) : (
          <p id="wallet-address-hint" className="text-[12px] text-ink-soft">
            Your public address is safe to share. Never paste your secret recovery phrase.
          </p>
        )}
        {walletsFull && (
          <p className="text-[12px] text-ink-soft">
            You are tracking 10 wallets (the maximum). Adding another will replace the oldest one.
          </p>
        )}
      </form>
    </section>
  );
}
