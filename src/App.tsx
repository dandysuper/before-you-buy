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
    <div className="flex flex-col gap-fluid-md" aria-label="Checking the token">
      <div className="flex items-center gap-static-md">
        <div className="skeleton w-static-xl h-static-xl rounded-full" />
        <div className="skeleton h-static-xl w-[240px] rounded-sm" />
      </div>
      <div className="skeleton h-[200px] rounded-lg" />
      <p className="text-[14px] text-ink-soft">Looking at holders, trading money and creator powers...</p>
      {[0, 1, 2, 3].map((i) => <div key={i} className="skeleton h-static-2xl rounded-lg" />)}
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
    <div className="min-h-screen flex flex-col pb-[calc(92px+env(safe-area-inset-bottom))] sm:pb-0">
      <header className="sticky top-0 z-10 pt-[calc(env(safe-area-inset-top)+8px)] px-3">
        <div className="glass-bar max-w-[1100px] mx-auto rounded-[24px] px-3 sm:px-5 flex items-center justify-between gap-4 min-h-[60px]">
          <button
            type="button"
            onClick={() => goHome()}
            className="pressable flex items-center gap-2.5 cursor-pointer rounded-full pr-2 focus-visible:outline-3 focus-visible:outline-glass-primary/60"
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
                className={`pressable min-h-[40px] px-4 rounded-full text-[14px] font-semibold cursor-pointer ${
                  tab === i ? 'bg-white/90 text-glass-primary-deep shadow-[0_4px_12px_-6px_rgba(15,23,42,0.35)]' : 'text-ink-soft'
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
              <div className="glass rounded-[22px] p-5 flex flex-col gap-3 mb-4" role="alert">
                <p className="text-[17px] font-semibold text-glass-bad">We could not check that token</p>
                <p className="text-[15px] text-ink-soft">{error}</p>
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
