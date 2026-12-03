import { PButtonPure, PInlineNotification, PTabsBar, PText } from '@porsche-design-system/components-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import Attribution from './components/Attribution';
import HomeView from './components/HomeView';
import TokenReportView from './components/TokenReportView';
import WalletView from './components/WalletView';
import WatchlistView from './components/WatchlistView';
import { checkToken, type TokenReport } from './lib/api';
import { SOLANA_ADDRESS_RE } from './lib/format';
import { useWatchlist } from './lib/useWatchlist';

const tabs = ['Check a token', 'My wallet', 'Watchlist'];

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
      <PText size="small" color="contrast-medium">Looking at holders, trading money and creator powers...</PText>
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
    if (initial) void runCheck(initial, false);
    const onPop = () => {
      const t = tokenFromUrl();
      if (t) void runCheck(t, false);
      else goHome(false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [runCheck, goHome]);

  const showHome = tab === 0 && !report && !loading;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="border-b border-contrast-low bg-canvas sticky top-0 z-10">
        <div className="max-w-[1200px] mx-auto px-fluid-md pt-static-md flex flex-col gap-static-sm">
          <div className="flex items-center justify-between gap-static-md">
            <PButtonPure icon="search" size="medium" onClick={() => goHome()} className="font-semibold">
              Before You Buy
            </PButtonPure>
            <PText size="x-small" color="contrast-medium" className="hidden sm:block">Safety checks for Solana tokens</PText>
          </div>
          <PTabsBar activeTabIndex={tab} onUpdate={(e) => {
            const i = e.detail.activeTabIndex;
            if (i === 0) goHome();
            else setTab(i);
          }}>
            {tabs.map((t) => <button key={t} type="button">{t}</button>)}
          </PTabsBar>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-fluid-md py-fluid-lg">
        {tab === 0 && (
          <>
            {error && (
              <div className="flex flex-col gap-fluid-sm mb-fluid-md">
                <PInlineNotification state="error" heading="We could not check that token" description={error} dismissButton={false} />
                <PButtonPure icon="arrow-left" className="self-start" onClick={() => goHome()}>Back to start</PButtonPure>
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

      <footer className="border-t border-contrast-low bg-surface">
        <div className="max-w-[1200px] mx-auto px-fluid-md py-fluid-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-static-sm">
          <PText size="x-small" color="contrast-medium">
            Before You Buy gives general information, not financial advice. Always do your own research.
          </PText>
          <Attribution />
        </div>
      </footer>
    </div>
  );
}
