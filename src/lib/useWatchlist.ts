import { useCallback, useEffect, useState } from 'react';
import { addToWatchlist, listWatchlist, removeFromWatchlist, type TokenSummary, type WatchItem } from './api';
import { getDeviceId } from './device';

export interface Watchlist {
  items: WatchItem[];
  loading: boolean;
  error: string | null;
  isWatched: (address: string) => boolean;
  toggle: (t: TokenSummary) => Promise<void>;
}

export function useWatchlist(): Watchlist {
  const [device] = useState(getDeviceId);
  const [items, setItems] = useState<WatchItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      setItems(await listWatchlist(device));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [device]);

  useEffect(() => {
    const timer = window.setTimeout(() => void reload(), 0);
    return () => window.clearTimeout(timer);
  }, [reload]);

  const isWatched = useCallback((address: string) => items.some((i) => i.token_address === address), [items]);

  const toggle = useCallback(
    async (t: TokenSummary) => {
      try {
        if (items.some((i) => i.token_address === t.address)) await removeFromWatchlist(device, t.address);
        else await addToWatchlist(device, t);
        await reload();
      } catch (e) {
        setError((e as Error).message);
      }
    },
    [device, items, reload],
  );

  return { items, loading, error, isWatched, toggle };
}
