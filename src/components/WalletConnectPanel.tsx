import { useEffect, useRef, useState } from 'react';
import { SOLANA_ADDRESS_RE } from '../lib/format';
import { isAndroidApp } from '../lib/native';
import { useSavedWallets } from '../lib/useSavedWallets';
import { useWalletConnect } from '../lib/useWalletConnect';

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

/** Connect a Solana wallet (MWA in the APK, Wallet Standard on the web) or paste an address. */
export default function WalletConnectPanel({ onAdded, compact = false }: Props) {
  const saved = useSavedWallets();
  const wc = useWalletConnect();
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const handled = useRef<string | null>(null);
  const addSaved = saved.add;

  // When a wallet finishes connecting, save its public address.
  useEffect(() => {
    if (!wc.address || wc.address === handled.current) return;
    handled.current = wc.address;
    addSaved({
      address: wc.address,
      label: wc.walletName ? `My ${wc.walletName}` : 'Connected wallet',
      via: 'connected',
      walletName: wc.walletName ?? undefined,
    });
    onAdded?.(wc.address);
  }, [wc.address, wc.walletName, addSaved, onAdded]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = value.trim();
    if (!SOLANA_ADDRESS_RE.test(addr)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    saved.add({ address: addr, label: `Wallet ${saved.wallets.length + 1}`, via: 'pasted' });
    setValue('');
    onAdded?.(addr);
  };

  const webNoWallets = !isAndroidApp && wc.options.length === 0;

  return (
    <section className={`glass rounded-[24px] p-5 flex flex-col gap-4 ${compact ? '' : 'rise-in'}`}>
      <div className="flex flex-col gap-1">
        <h2 className="text-[20px] font-semibold text-ink">{compact ? 'Add another wallet' : 'Add a wallet to track'}</h2>
        <p className="text-[14px] leading-relaxed text-ink-soft">
          Connect your wallet app or paste any public address. We only read it, we can never move your money.
        </p>
      </div>

      {wc.options.length > 0 && (
        <div className="flex flex-col gap-2">
          {wc.options.map((o, i) => (
            <button
              key={o.name}
              type="button"
              disabled={wc.connecting}
              onClick={() => wc.connectTo(o.name)}
              className={`btn w-full justify-start ${i === 0 ? 'btn-primary' : 'btn-glass'}`}
            >
              {o.icon && o.kind !== 'mwa' ? (
                <img src={o.icon} alt="" className="w-6 h-6 rounded-md" />
              ) : (
                <WalletGlyph />
              )}
              <span className="flex-1 text-left">
                {wc.connectingName === o.name ? 'Waiting for your wallet…' : o.kind === 'mwa' ? o.label : `Connect ${o.label}`}
              </span>
              {!o.installed && o.kind === 'extension' && <span className="text-[12px] font-medium opacity-80">Not installed</span>}
            </button>
          ))}
          {isAndroidApp && (
            <p className="text-[13px] text-ink-soft">
              Uses Solana Mobile Wallet Adapter: your wallet app (Phantom, Solflare and others) opens so you can approve sharing your address.
            </p>
          )}
        </div>
      )}

      {webNoWallets && (
        <p className="text-[14px] text-ink-soft glass-inset rounded-[16px] p-3">
          No wallet extension found in this browser. Paste your wallet address below, or install Phantom or Solflare to connect.
        </p>
      )}

      {wc.error && (
        <p role="alert" className="text-[14px] text-glass-bad bg-white/60 rounded-[14px] p-3">
          {wc.error}
        </p>
      )}

      <form onSubmit={submit} className="flex flex-col gap-2" noValidate>
        <label htmlFor="wallet-address" className="text-[13px] font-semibold text-ink-soft">
          {wc.options.length > 0 ? 'Or paste a wallet address' : 'Paste a wallet address'}
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            id="wallet-address"
            className="glass-input flex-1"
            placeholder="Solana wallet address"
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            value={value}
            aria-invalid={invalid}
            aria-describedby={invalid ? 'wallet-address-error' : undefined}
            onChange={(e) => {
              setValue(e.target.value);
              if (invalid) setInvalid(false);
            }}
          />
          <button type="submit" className="btn btn-glass">Add wallet</button>
        </div>
        {invalid && (
          <p id="wallet-address-error" className="text-[13px] text-glass-bad">
            That does not look like a Solana wallet address. It should be 32 to 44 letters and numbers.
          </p>
        )}
      </form>
    </section>
  );
}
