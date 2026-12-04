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
      wallets = raw.filter(
        (w): w is SavedWallet => typeof w === 'object' && w !== null && typeof (w as SavedWallet).address === 'string',
      );
    }
    selected = localStorage.getItem(SELECTED_KEY);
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
    const exists = state.wallets.some((x) => x.address === w.address);
    const wallets = exists
      ? state.wallets.map((x) => (x.address === w.address ? { ...x, ...w, label: w.label || x.label } : x))
      : [...state.wallets, { ...w, addedAt: new Date().toISOString() }].slice(-MAX_WALLETS);
    write({ wallets, selected: w.address });
  }, []);

  const remove = useCallback((address: string) => {
    const wallets = state.wallets.filter((w) => w.address !== address);
    const selected = state.selected === address ? (wallets[0]?.address ?? null) : state.selected;
    write({ wallets, selected });
  }, []);

  const rename = useCallback((address: string, label: string) => {
    write({ ...state, wallets: state.wallets.map((w) => (w.address === address ? { ...w, label } : w)) });
  }, []);

  const select = useCallback((address: string) => {
    if (state.wallets.some((w) => w.address === address)) write({ ...state, selected: address });
  }, []);

  return { wallets: s.wallets, selected: s.selected, add, remove, rename, select, full: s.wallets.length >= MAX_WALLETS };
}
