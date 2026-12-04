import { App as NativeApp } from '@capacitor/app';
import { useCallback, useEffect, useRef, useState } from 'react';
import Attribution from './components/Attribution';
import BottomNav, { type NavDestination } from './components/BottomNav';
import HomeView from './components/HomeView';
import TokenReportView from './components/TokenReportView';
import WalletView from './components/WalletView';
import WatchlistView from './components/WatchlistView';
import { checkToken, type TokenReport } from './lib/api';
import { SOLANA_ADDRESS_RE } from './lib/format';
import { isNativeApp } from './lib/native';
import { useWatchlist } from './lib/useWatchlist';

const destinations: NavDestination[] = [
  { label: 'Check a token', icon: 'search', activeIcon: 'search' },
  { label: 'Wallet tracker', icon: 'card', activeIcon: 'card' },
  { label: 'Watchlist', icon: 'star', activeIcon: 'star-filled' },
];
const shortLabels = ['Check', 'Wallets', 'Watchlist'];

function tokenFromUrl() {
  const t = new URLSearchParams(window.location.search).get('token')?.trim() ?? '';
  return SOLANA_ADDRESS_RE.test(t) ? t : null;
}

function ReportSkeleton() {
  return (
    <div className="flex flex-col gap-5 rise-in" aria-label="Checking the token" aria-busy="true">
      <div className="skeleton h-11 w-44 rounded-full" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="skeleton w-14 h-14 rounded-full shrink-0" />
          <div className="flex flex-col gap-2">
            <div className="skeleton h-7 w-44 rounded-xl" />
            <div className="skeleton h-5 w-36 rounded-lg" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="skeleton h-11 w-24 rounded-[14px]" />
          <div className="skeleton h-11 w-32 rounded-[14px]" />
        </div>
      </div>

      <div className="glass-elevated rounded-[28px] p-5 flex flex-col gap-4 relative overflow-hidden">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-glass-primary animate-pulse shrink-0" aria-hidden="true" />
          <p className="text-[14px] font-semibold text-ink-soft" role="status">
            Looking at holders, trading money and creator powers…
          </p>
        </div>
        <div className="skeleton-inset h-9 w-40 rounded-xl" />
        <div className="flex flex-col gap-2">
          <div className="skeleton-inset h-4 w-full rounded-lg" />
          <div className="skeleton-inset h-4 w-4/5 rounded-lg" />
        </div>
        <div className="flex flex-col gap-2 pt-1">
          <div className="flex justify-between">
            <div className="skeleton-inset h-3.5 w-20 rounded-md" />
            <div className="skeleton-inset h-3.5 w-14 rounded-md" />
          </div>
          <div className="skeleton-inset h-2.5 w-full rounded-full" />
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="skeleton h-6 w-40 rounded-lg" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="glass rounded-[20px] p-4 flex gap-3 items-start">
            <div className="skeleton-inset w-8 h-8 rounded-full shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="skeleton-inset h-4 w-44 rounded-md" />
              <div className="skeleton-inset h-3.5 w-full rounded-md" />
              <div className="skeleton-inset h-3.5 w-2/3 rounded-md" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  const watchlist = useWatchlist();
  const [tab, setTab] = useState(0);
  const [report, setReport] = useState<TokenReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestId = useRef(0);

  const runCheck = useCallback(async (address: string, push: boolean) => {
    const id = ++requestId.current;
    setTab(0);
    setError(null);
    setLoading(true);
    setReport(null);
    if (push) window.history.pushState(null, '', `?token=${address}`);
    window.scrollTo({ top: 0 });
    try {
      const r = await checkToken(address);
      if (id !== requestId.current) return;
      setReport(r);
      setRefreshKey((k) => k + 1);
    } catch (e) {
      if (id !== requestId.current) return;
      setError((e as Error).message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, []);

  const goHome = useCallback((push = true) => {
    requestId.current++;
    setTab(0);
    setReport(null);
    setError(null);
    setLoading(false);
    if (push && window.location.search) window.history.pushState(null, '', window.location.pathname);
  }, []);

  useEffect(() => {
    const initial = tokenFromUrl();
    // Deferred so the first paint is not interrupted by a synchronous state update.
    const timer = initial ? window.setTimeout(() => void runCheck(initial, false), 0) : undefined;
    const onPop = () => {
      const t = tokenFromUrl();
      if (t) void runCheck(t, false);
      else goHome(false);
    };
    window.addEventListener('popstate', onPop);
    return () => {
      window.removeEventListener('popstate', onPop);
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [runCheck, goHome]);

  const selectTab = useCallback((i: number) => {
    if (i === 0) goHome();
    else setTab(i);
    window.scrollTo({ top: 0 });
  }, [goHome]);

  const backState = useRef({ tab, onReport: false });
  useEffect(() => {
    backState.current = { tab, onReport: !!report || loading || !!error };
  }, [tab, report, loading, error]);

  useEffect(() => {
    if (!isNativeApp) return;
    const handle = NativeApp.addListener('backButton', () => {
      const { tab: current, onReport } = backState.current;
      if (current !== 0) selectTab(0);
      else if (onReport) goHome();
      else void NativeApp.exitApp();
    });
    return () => {
      void handle.then((h) => h.remove());
    };
  }, [goHome, selectTab]);

  const showHome = tab === 0 && !report && !loading;

  return (
    <div className="min-h-screen flex flex-col pb-[calc(104px+env(safe-area-inset-bottom))] sm:pb-0">
      <header className="sticky top-0 z-10 pt-[calc(env(safe-area-inset-top)+8px)] px-3">
        <div className="glass-bar max-w-[1100px] mx-auto rounded-[24px] px-3 sm:px-5 flex items-center justify-between gap-4 min-h-[60px]">
          <button
            type="button"
            onClick={() => goHome()}
            className="pressable min-h-[44px] flex items-center gap-2.5 cursor-pointer rounded-full pr-2.5 focus-visible:outline-3 focus-visible:outline-glass-primary/65"
          >
            <span
              aria-hidden="true"
              className="w-9 h-9 rounded-[12px] flex items-center justify-center text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.8)]"
              style={{ background: 'linear-gradient(145deg, #60a5fa 0%, #2563eb 55%, #7c3aed 100%)' }}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeWidth="2" />
                <path d="M15 15l5 5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <path d="M8 10.6l1.8 1.8 3.4-3.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className="text-[17px] font-bold tracking-tight text-ink">Before You Buy</span>
          </button>
          <nav aria-label="Main" className="hidden sm:flex items-center gap-1 p-1 rounded-full glass-inset">
            {destinations.map((d, i) => (
              <button
                key={d.label}
                type="button"
                onClick={() => selectTab(i)}
                aria-current={tab === i ? 'page' : undefined}
                className={`pressable min-h-[44px] px-4 rounded-full text-[14px] font-semibold cursor-pointer ${
                  tab === i ? 'bg-white/90 text-glass-primary-deep shadow-[0_4px_12px_-6px_rgba(15,23,42,0.35)]' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {d.label}
              </button>
            ))}
          </nav>
          <p className="hidden lg:block text-[13px] text-ink-soft">Safety checks for Solana tokens</p>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1100px] mx-auto px-4 py-5 sm:py-8">
        {tab === 0 && (
          <>
            {error && (
              <div className="glass-elevated rounded-[24px] p-5 flex flex-col gap-3 mb-4 rise-in" role="alert">
                <p className="text-[18px] font-semibold text-glass-bad">We could not check that token</p>
                <p className="text-[15px] leading-relaxed text-ink-soft">{error}</p>
                <button type="button" className="btn btn-glass btn-sm self-start" onClick={() => goHome()}>Back to start</button>
              </div>
            )}
            {loading && <ReportSkeleton />}
            {report && <TokenReportView report={report} watchlist={watchlist} onBack={() => goHome()} />}
            {showHome && !error && <HomeView onCheck={(a) => void runCheck(a, true)} loading={loading} refreshKey={refreshKey} />}
          </>
        )}
        {tab === 1 && <WalletView onOpenToken={(a) => void runCheck(a, true)} />}
        {tab === 2 && <WatchlistView watchlist={watchlist} onOpenToken={(a) => void runCheck(a, true)} onGoHome={() => goHome()} />}
      </main>

      <footer className="px-4 pb-4">
        <div className="glass max-w-[1100px] mx-auto rounded-[22px] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <p className="text-[13px] text-ink-soft">
            Before You Buy gives general information, not financial advice. Always do your own research.
          </p>
          <Attribution />
        </div>
      </footer>

      <BottomNav
        destinations={destinations.map((d, i) => ({ ...d, label: shortLabels[i] }))}
        active={tab}
        onSelect={selectTab}
      />
    </div>
  );
}
