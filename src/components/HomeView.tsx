import { useEffect, useState } from 'react';
import { fetchTrending, type TokenSummary } from '../lib/api';
import { SOLANA_ADDRESS_RE } from '../lib/format';
import { supabaseUrl } from '../lib/supabase';
import HowItWorks from './HowItWorks';
import RecentFeed from './RecentFeed';
import Attribution from './Attribution';
import TokenAvatar from './TokenAvatar';

interface Props {
  onCheck: (address: string) => void;
  loading: boolean;
  refreshKey: number;
}

export default function HomeView({ onCheck, loading, refreshKey }: Props) {
  const [value, setValue] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [trending, setTrending] = useState<TokenSummary[] | null>(null);
  const [trendingError, setTrendingError] = useState(false);

  useEffect(() => {
    let alive = true;
    fetchTrending()
      .then((t) => alive && setTrending(t))
      .catch(() => alive && setTrendingError(true));
    return () => {
      alive = false;
    };
  }, []);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const addr = value.trim();
    if (!SOLANA_ADDRESS_RE.test(addr)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onCheck(addr);
  };

  return (
    <div className="flex flex-col gap-6">
      <section className="glass-elevated rounded-[28px] p-5 sm:p-8 relative overflow-hidden rise-in">
        <div
          aria-hidden="true"
          className="absolute -top-20 -right-16 w-72 h-72 rounded-full blur-2xl opacity-80 pointer-events-none"
          style={{ background: 'radial-gradient(circle, rgba(96,165,250,.6), rgba(167,139,250,.3) 55%, transparent 75%)' }}
        />
        <div className="relative grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-6 items-center">
          <div className="flex flex-col gap-4">
            <span className="self-start inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/75 border border-white/90 text-[12px] font-semibold text-glass-primary-deep shadow-[0_2px_10px_-6px_rgba(37,99,235,0.3)]">
              <span className="w-2 h-2 rounded-full bg-glass-primary" aria-hidden="true" />
              Solana token safety check
            </span>
            <h1 className="text-[30px] sm:text-[42px] leading-[1.12] font-bold tracking-tight text-ink">
              Check a coin before you put money in.
            </h1>
            <p className="text-[16px] leading-relaxed text-ink-soft max-w-[520px]">
              Paste any Solana token address. In seconds you get a clear answer, <b className="font-semibold text-glass-ok">Looks OK</b>,{' '}
              <b className="font-semibold text-glass-warn">Be careful</b> or <b className="font-semibold text-glass-bad">High risk</b>, with the reasons in plain words.
            </p>
            <form onSubmit={submit} className="flex flex-col sm:flex-row gap-2" noValidate>
              <label htmlFor="token-address" className="sr-only">Token address</label>
              <input
                id="token-address"
                className="glass-input flex-1"
                placeholder="Paste a Solana token address"
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                value={value}
                aria-invalid={invalid}
                aria-describedby={invalid ? 'token-address-error' : undefined}
                onChange={(e) => {
                  setValue(e.target.value);
                  if (invalid) setInvalid(false);
                }}
              />
              <button type="submit" className="btn btn-primary" disabled={loading}>
                {loading ? 'Checking…' : 'Check it'}
              </button>
            </form>
            {invalid && (
              <p id="token-address-error" className="text-[13px] text-glass-bad -mt-2">
                That does not look like a Solana token address. It should be 32 to 44 letters and numbers.
              </p>
            )}
            <div className="flex flex-col gap-2">
              <p className="text-[13px] font-medium text-ink-soft">Or try one that is trending right now</p>
              {!trending && !trendingError && (
                <div className="flex gap-2 flex-wrap" aria-hidden="true">
                  {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-11 w-[96px] rounded-full" />)}
                </div>
              )}
              {trendingError && <p className="text-[13px] text-ink-soft">Trending tokens are not available right now.</p>}
              {trending && (
                <div className="flex gap-2 flex-wrap">
                  {trending.map((t) => (
                    <button key={t.address} type="button" className="chip" onClick={() => onCheck(t.address)} disabled={loading}>
                      <TokenAvatar image={t.image} symbol={t.symbol} size="xs" />
                      {t.symbol}
                    </button>
                  ))}
                </div>
              )}
              {trending && trending.length > 0 && <Attribution />}
            </div>
          </div>
          <div className="hidden md:flex justify-center">
            <img
              src={`${supabaseUrl}/storage/v1/object/public/site-assets/hero-coin-lens.webp`}
              alt=""
              className="w-full max-w-[340px] h-auto drop-shadow-[0_24px_40px_rgba(37,99,235,0.25)]"
            />
          </div>
        </div>
      </section>

      <RecentFeed onPick={onCheck} refreshKey={refreshKey} />
      <HowItWorks />
    </div>
  );
}
