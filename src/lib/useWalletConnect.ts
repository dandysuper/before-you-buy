import { SolanaMobileWalletAdapterWalletName } from '@solana-mobile/wallet-adapter-mobile';
import { WalletReadyState } from '@solana/wallet-adapter-base';
import { useWallet } from '@solana/wallet-adapter-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isAndroidApp } from './native';

export interface ConnectOption {
  name: string;
  label: string;
  icon: string | null;
  installed: boolean;
  kind: 'mwa' | 'extension';
}

/**
 * Wallets a newcomer can connect:
 *  - Android APK: Mobile Wallet Adapter (opens the installed Solana wallet app, e.g. Phantom / Solflare)
 *  - Web: Wallet Standard wallets detected in the browser (Phantom, Solflare, Backpack, ...)
 * Only the public address is read. The app never asks to sign or send anything.
 */
export function useWalletConnect() {
  const { wallets, select, disconnect, wallet, publicKey, connecting } = useWallet();
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const options: ConnectOption[] = wallets
    .filter((w) => {
      const isMwa = w.adapter.name === SolanaMobileWalletAdapterWalletName;
      if (isAndroidApp) return isMwa;
      if (isMwa) return typeof navigator !== 'undefined' && /android/i.test(navigator.userAgent);
      return true;
    })
    .map((w): ConnectOption => {
      const isMwa = w.adapter.name === SolanaMobileWalletAdapterWalletName;
      return {
        name: w.adapter.name,
        label: isMwa ? (isAndroidApp ? 'Connect wallet app' : 'Mobile Wallet Adapter') : w.adapter.name,
        icon: typeof w.adapter.icon === 'string' ? w.adapter.icon : null,
        installed: w.readyState === WalletReadyState.Installed || isMwa,
        kind: isMwa ? 'mwa' : 'extension',
      };
    })
    .sort((a, b) => Number(b.installed) - Number(a.installed));

  // Selecting a wallet updates React state asynchronously, so connect once the chosen one is selected.
  const started = useRef<string | null>(null);
  useEffect(() => {
    if (!pending || !wallet || wallet.adapter.name !== pending || started.current === pending) return;
    started.current = pending;
    wallet.adapter
      .connect()
      .catch((e: unknown) => {
        const msg = e instanceof Error ? e.message : '';
        setError(
          /reject|declin|cancel/i.test(msg)
            ? 'The connection was cancelled in your wallet.'
            : 'We could not connect to that wallet. You can paste your wallet address instead.',
        );
      })
      .finally(() => {
        started.current = null;
        setPending(null);
      });
  }, [pending, wallet]);

  const connectTo = useCallback(
    (name: string) => {
      setError(null);
      if (wallet?.adapter.name === name && wallet.adapter.connected) return;
      setPending(name);
      select(name as Parameters<typeof select>[0]);
    },
    [select, wallet],
  );

  const address = publicKey ? publicKey.toBase58() : null;
  const rawName = wallet?.adapter.name ?? null;
  const walletName = rawName === SolanaMobileWalletAdapterWalletName ? 'wallet app' : rawName;

  return {
    options,
    connectTo,
    connecting: connecting || pending !== null,
    connectingName: pending,
    address,
    walletName,
    disconnect,
    error,
    clearError: () => setError(null),
  };
}
