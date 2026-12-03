import { PButton, PHeading, PInputSearch, PTag, PText } from '@porsche-design-system/components-react';
import { useEffect, useState } from 'react';
import { fetchTrending, type TokenSummary } from '../lib/api';
import { SOLANA_ADDRESS_RE } from '../lib/format';
import { supabaseUrl } from '../lib/supabase';
import HowItWorks from './HowItWorks';
import RecentFeed from './RecentFeed';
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
    <div className="flex flex-col gap-fluid-lg">
      <section className="grid grid-cols-1 md:grid-cols-[3fr_2fr] gap-fluid-md items-center">
        <div className="flex flex-col gap-fluid-sm order-2 md:order-1">
          <PText size="small" weight="semi-bold" color="contrast-medium">Solana token safety check</PText>
          <PHeading size="xx-large" tag="h1">Check a coin before you put money in.</PHeading>
          <PText size="medium" color="contrast-high">
            Paste any Solana token address. In seconds you get a clear answer, Looks OK, Be careful or High risk, with the reasons in plain words.
          </PText>
          <form onSubmit={submit} className="flex flex-col sm:flex-row gap-static-sm sm:items-start" noValidate>
            <PInputSearch
              className="flex-1"
              name="token"
              label="Token address"
              hideLabel
              placeholder="Paste a Solana token address"
              value={value}
              indicator
              clear
              state={invalid ? 'error' : 'none'}
              message={invalid ? 'That does not look like a Solana token address. It should be 32 to 44 letters and numbers.' : ''}
              onInput={(e) => {
                setValue((e.target as HTMLInputElement).value);
                if (invalid) setInvalid(false);
              }}
            />
            <PButton type="submit" loading={loading} icon="search">Check it</PButton>
          </form>
          <div className="flex flex-col gap-static-sm">
            <PText size="x-small" color="contrast-medium">Or try one that is trending right now</PText>
            {!trending && !trendingError && (
              <div className="flex gap-static-sm flex-wrap" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((i) => <div key={i} className="skeleton h-static-lg w-[88px] rounded-sm" />)}
              </div>
            )}
            {trendingError && <PText size="x-small" color="contrast-medium">Trending tokens are not available right now.</PText>}
            {trending && (
              <div className="flex gap-static-sm flex-wrap">
                {trending.map((t) => (
                  <PTag key={t.address} variant="secondary">
                    <button type="button" onClick={() => onCheck(t.address)} disabled={loading}>
                      <span className="inline-flex items-center gap-static-xs">
                        <TokenAvatar image={t.image} symbol={t.symbol} size="xs" />
                        {t.symbol}
                      </span>
                    </button>
                  </PTag>
                ))}
              </div>
            )}
          </div>
        </div>
        <div className="order-1 md:order-2 flex justify-center">
          <img src={`${supabaseUrl}/storage/v1/object/public/site-assets/hero-coin-lens.webp`} alt="" className="w-full max-w-[280px] md:max-w-[380px] h-auto" />
        </div>
      </section>

      <RecentFeed onPick={onCheck} refreshKey={refreshKey} />
      <HowItWorks />
    </div>
  );
}
