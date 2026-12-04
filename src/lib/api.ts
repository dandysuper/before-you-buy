import { supabase } from './supabase';
import { tokenCheckHeaders, tokenCheckUrl } from './backend';

export type Level = 'ok' | 'careful' | 'risky';
export type CheckStatus = 'good' | 'warn' | 'bad' | 'unknown';

export interface Verdict {
  level: Level;
  score: number;
  reason: string;
}

export interface TokenCheck {
  id: string;
  title: string;
  status: CheckStatus;
  summary: string;
  explainer: string;
}

export interface TokenReport {
  token: {
    address: string;
    name: string;
    symbol: string;
    image: string | null;
    priceUsd: number | null;
    change24h: number | null;
    change7d: number | null;
    marketCapUsd: number | null;
    liquidityUsd: number | null;
    volume24hUsd: number | null;
    holderCount: number | null;
    website: string | null;
    twitter: string | null;
    coingeckoId: string | null;
  };
  verdict: Verdict;
  checks: TokenCheck[];
  chart: { t: number; price: number }[];
  topHolders: { rank: number | null; percentage: number | null; label: string | null; address: string }[];
  activity: { buys: number | null; sells: number | null; buyers: number | null; sellers: number | null };
  mainPoolName: string | null;
  checkedAt: string;
}

export interface TokenSummary {
  address: string;
  name: string;
  symbol: string;
  image: string | null;
}

export interface WalletHolding extends TokenSummary {
  amount: number;
  priceUsd: number | null;
  valueUsd: number | null;
  change24h: number | null;
  verdict: Verdict;
}

export interface WalletReport {
  owner: string;
  totalUsd: number;
  totalHoldings: number;
  holdings: WalletHolding[];
  needLook: number;
  unrealizedPnlUsd: number | null;
  realizedPnlUsd: number | null;
}

export interface RecentCheck {
  id: string;
  token_address: string;
  name: string;
  symbol: string;
  image_url: string | null;
  verdict: Level;
  score: number;
  created_at: string;
}

async function callFunction<T>(body: Record<string, string>, isValid: (d: unknown) => boolean): Promise<T> {
  let res: Response;
  try {
    res = await fetch(tokenCheckUrl, {
      method: 'POST',
      headers: tokenCheckHeaders(),
      body: JSON.stringify(body),
    });
  } catch {
    throw new Error('We could not connect. Check your internet connection and try again.');
  }
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = data && typeof data === 'object' && 'error' in data ? String((data as { error: unknown }).error) : '';
    throw new Error(msg || `Something went wrong (${res.status}). Please try again.`);
  }
  if (!isValid(data)) throw new Error('We received an unexpected answer. Please try again.');
  return data as T;
}

const isObj = (d: unknown): d is Record<string, unknown> => typeof d === 'object' && d !== null;

export function checkToken(address: string) {
  return callFunction<TokenReport>(
    { action: 'check', address },
    (d) => isObj(d) && isObj(d.token) && isObj(d.verdict) && Array.isArray(d.checks) && Array.isArray(d.chart),
  );
}

export async function fetchTrending() {
  const data = await callFunction<{ tokens: TokenSummary[] }>(
    { action: 'trending' },
    (d) => isObj(d) && Array.isArray(d.tokens),
  );
  return data.tokens;
}

export function scanWallet(address: string) {
  return callFunction<WalletReport>(
    { action: 'wallet', address },
    (d) => isObj(d) && Array.isArray(d.holdings) && typeof d.totalUsd === 'number',
  );
}

export async function fetchRecentChecks(): Promise<RecentCheck[]> {
  const { data, error } = await supabase
    .from('token_checks')
    .select('id, token_address, name, symbol, image_url, verdict, score, created_at')
    .order('created_at', { ascending: false })
    .limit(40);
  if (error) throw new Error('Could not load recent checks.');
  const seen = new Set<string>();
  return (data ?? []).filter((r) => (seen.has(r.token_address) ? false : (seen.add(r.token_address), true))).slice(0, 8);
}

export interface WatchItem {
  token_address: string;
  name: string;
  symbol: string;
  image_url: string | null;
  created_at: string;
}

export async function listWatchlist(device: string): Promise<WatchItem[]> {
  const { data, error } = await supabase.rpc('watchlist_list', { p_device: device });
  if (error) throw new Error('Could not load your watchlist.');
  return (data ?? []) as WatchItem[];
}

export async function addToWatchlist(device: string, t: TokenSummary) {
  const { error } = await supabase.rpc('watchlist_add', {
    p_device: device,
    p_token: t.address,
    p_name: t.name,
    p_symbol: t.symbol,
    p_image: t.image ?? '',
  });
  if (error) throw new Error('Could not save to your watchlist.');
}

export async function removeFromWatchlist(device: string, address: string) {
  const { error } = await supabase.rpc('watchlist_remove', { p_device: device, p_token: address });
  if (error) throw new Error('Could not remove from your watchlist.');
}

export interface PortfolioHolding extends TokenSummary {
  amount: number;
  priceUsd: number | null;
  valueUsd: number | null;
  change24h: number | null;
  /** null when we did not run the quick safety check for this token (open it for the full check). */
  verdict: Verdict | null;
}

export interface Portfolio {
  owner: string;
  /** Where the token amounts came from: Solana RPC (preferred) or CoinGecko's wallet endpoint as fallback. */
  holdingsSource: 'solana-rpc' | 'coingecko';
  sol: {
    amount: number;
    nativeAmount: number | null;
    wrappedAmount: number | null;
    priceUsd: number | null;
    valueUsd: number | null;
    change24h: number | null;
  };
  totalUsd: number;
  change24hUsd: number | null;
  change24hPct: number | null;
  totalHoldings: number;
  unpricedTokenCount: number;
  holdings: PortfolioHolding[];
  needLook: number;
  updatedAt: string;
}

const WSOL_MINT = 'So11111111111111111111111111111111111111112';
const NATIVE_SOL_ADDR = '11111111111111111111111111111111';

/**
 * Wallet tracker data. Uses the new `portfolio` action (holdings from Solana RPC, prices from CoinGecko).
 * If the deployed edge function is older and does not know that action yet, fall back to the
 * existing `wallet` action so the tracker still shows real data.
 */
export async function fetchPortfolio(address: string): Promise<Portfolio> {
  const cleanAddress = address.trim();
  try {
    return await callFunction<Portfolio>(
      { action: 'portfolio', address: cleanAddress },
      (d) =>
        isObj(d) &&
        typeof d.owner === 'string' &&
        (d.holdingsSource === 'solana-rpc' || d.holdingsSource === 'coingecko') &&
        Array.isArray(d.holdings) &&
        isObj(d.sol) &&
        typeof d.totalUsd === 'number',
    );
  } catch (e) {
    if (!/unknown action/i.test((e as Error).message)) throw e;
    const w = await scanWallet(cleanAddress);
    const isSolHolding = (h: WalletHolding) =>
      h.address === NATIVE_SOL_ADDR || h.address === WSOL_MINT || (h.symbol.toUpperCase() === 'SOL' && h.name === 'Solana');
    const nativeSol = w.holdings.find((h) => h.address === NATIVE_SOL_ADDR);
    const wrappedSol = w.holdings.find((h) => h.address === WSOL_MINT);
    const solEntries = w.holdings.filter(isSolHolding);
    const solMeta = nativeSol ?? wrappedSol ?? solEntries[0] ?? null;
    const solAmount = solEntries.reduce((sum, h) => sum + h.amount, 0);
    const solPrice = solMeta?.priceUsd ?? null;
    const solValue = solPrice !== null ? solAmount * solPrice : solEntries.reduce((sum, h) => sum + (h.valueUsd ?? 0), 0) || null;

    // Normalize native SOL address to WSOL so tapping SOL opens a valid CoinGecko token check.
    const holdings: PortfolioHolding[] = w.holdings.map((h) =>
      h.address === NATIVE_SOL_ADDR ? { ...h, address: WSOL_MINT } : h,
    );

    let changeUsd = 0;
    let base = 0;
    for (const h of holdings) {
      if (h.valueUsd === null || h.change24h === null || h.change24h <= -99.99) continue;
      const prev = h.valueUsd / (1 + h.change24h / 100);
      if (!Number.isFinite(prev) || prev <= 0) continue;
      changeUsd += h.valueUsd - prev;
      base += prev;
    }

    return {
      owner: w.owner,
      holdingsSource: 'coingecko',
      sol: {
        amount: solAmount,
        nativeAmount: nativeSol ? nativeSol.amount : null,
        wrappedAmount: wrappedSol ? wrappedSol.amount : null,
        priceUsd: solPrice,
        valueUsd: solValue,
        change24h: solMeta?.change24h ?? null,
      },
      totalUsd: w.totalUsd,
      change24hUsd: base > 0 ? changeUsd : null,
      change24hPct: base > 0 ? (changeUsd / base) * 100 : null,
      totalHoldings: w.totalHoldings,
      unpricedTokenCount: 0,
      holdings,
      needLook: w.needLook,
      updatedAt: new Date().toISOString(),
    };
  }
}
