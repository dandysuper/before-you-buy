import { useCallback, useSyncExternalStore } from 'react';

export interface SavedWallet {
  address: string;
  label: string;
  /** How it was added: connected through a wallet app, or pasted by address. */
  via: 'connected' | 'pasted';
  walletName?: string;
  addedAt: string;
}

const KEY = 'byb-saved-wallets';
const SELECTED_KEY = 'byb-selected-wallet';
const MAX_WALLETS = 10;

interface State {
  wallets: SavedWallet[];
  selected: string | null;
}

function read(): State {
  let wallets: SavedWallet[] = [];
  let selected: string | null = null;
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]') as unknown;
    if (Array.isArray(raw)) {
      const seen = new Set<string>();
      for (const item of raw) {
        if (typeof item !== 'object' || item === null) continue;
        const w = item as Partial<SavedWallet>;
        const address = typeof w.address === 'string' ? w.address.trim() : '';
        if (!address || seen.has(address)) continue;
        seen.add(address);
        wallets.push({
          address,
          label: typeof w.label === 'string' && w.label.trim() ? w.label.trim() : `Wallet ${wallets.length + 1}`,
          via: w.via === 'connected' ? 'connected' : 'pasted',
          walletName: typeof w.walletName === 'string' ? w.walletName : undefined,
          addedAt: typeof w.addedAt === 'string' ? w.addedAt : new Date().toISOString(),
        });
      }
      wallets = wallets.slice(-MAX_WALLETS);
    }
    selected = localStorage.getItem(SELECTED_KEY)?.trim() ?? null;
  } catch {
    // ignore corrupt storage
  }
  if (!selected || !wallets.some((w) => w.address === selected)) selected = wallets[0]?.address ?? null;
  return { wallets, selected };
}

let state: State = typeof localStorage === 'undefined' ? { wallets: [], selected: null } : read();
const listeners = new Set<() => void>();

function write(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next.wallets));
    if (next.selected) localStorage.setItem(SELECTED_KEY, next.selected);
    else localStorage.removeItem(SELECTED_KEY);
  } catch {
    // storage full or blocked: keep in memory
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSavedWallets() {
  const s = useSyncExternalStore(subscribe, () => state, () => state);

  const add = useCallback((w: Omit<SavedWallet, 'addedAt'>) => {
    const address = w.address.trim();
    if (!address) return;
    const label = w.label.trim();
    const exists = state.wallets.some((x) => x.address === address);
    const wallets = exists
      ? state.wallets.map((x) => {
          if (x.address !== address) return x;
          const upgraded = x.via !== 'connected' && w.via === 'connected';
          const via: SavedWallet['via'] = x.via === 'connected' || w.via === 'connected' ? 'connected' : 'pasted';
          return {
            ...x,
            via,
            walletName: w.walletName ?? x.walletName,
            label: upgraded && label ? label : x.label || label || `Wallet 1`,
          };
        })
      : [...state.wallets, { ...w, address, label: label || `Wallet ${state.wallets.length + 1}`, addedAt: new Date().toISOString() }].slice(-MAX_WALLETS);
    write({ wallets, selected: address });
  }, []);

  const remove = useCallback((address: string) => {
    const target = address.trim();
    const wallets = state.wallets.filter((w) => w.address !== target);
    const selected = state.selected === target ? (wallets[0]?.address ?? null) : state.selected;
    write({ wallets, selected });
  }, []);

  const rename = useCallback((address: string, label: string) => {
    const target = address.trim();
    const nextLabel = label.trim();
    if (!nextLabel) return;
    write({ ...state, wallets: state.wallets.map((w) => (w.address === target ? { ...w, label: nextLabel } : w)) });
  }, []);

  const select = useCallback((address: string) => {
    const target = address.trim();
    if (state.wallets.some((w) => w.address === target)) write({ ...state, selected: target });
  }, []);

  return { wallets: s.wallets, selected: s.selected, add, remove, rename, select, full: s.wallets.length >= MAX_WALLETS };
}
