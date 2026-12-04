import {
  SolanaMobileWalletAdapter,
  createDefaultAddressSelector,
} from '@solana-mobile/wallet-adapter-mobile';
import type { Adapter } from '@solana/wallet-adapter-base';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { clusterApiUrl } from '@solana/web3.js';
import { useCallback, useMemo, type ReactNode } from 'react';
import { isAndroidApp } from './native';

// The wallet adapter needs an RPC endpoint to know the cluster. We never send transactions,
// so the public endpoint is fine; override with VITE_SOLANA_RPC_URL if you have your own.
const endpoint = (import.meta.env.VITE_SOLANA_RPC_URL as string | undefined) || clusterApiUrl('mainnet-beta');

// We only read public addresses and store saved wallets ourselves via useSavedWallets.
// Skipping MWA's localStorage auth cache ensures each connect opens the wallet app fresh
// (so users can add multiple wallets or switch accounts) and never persists an auth token.
const emptyAuthorizationCache = {
  get: async () => undefined,
  set: async () => {},
  clear: async () => {},
};

export default function SolanaProviders({ children }: { children: ReactNode }) {
  const wallets = useMemo<Adapter[]>(() => {
    // Inside the Android APK (a WebView) WalletProvider skips Mobile Wallet Adapter because
    // it treats WebViews as unsupported. Add it explicitly so the APK can open Phantom /
    // Solflare through MWA. Browser extensions are picked up automatically via Wallet Standard.
    if (!isAndroidApp) return [];
    return [
      new SolanaMobileWalletAdapter({
        addressSelector: createDefaultAddressSelector(),
        appIdentity: {
          name: 'Before You Buy',
          // MWA shows the app identity to the wallet; use the origin the app is served from.
          uri: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
        authorizationResultCache: emptyAuthorizationCache,
        chain: 'solana:mainnet',
        // Suppress the default shadow-DOM modal, which misidentifies Android WebViews as
        // unsupported browsers. MWA still emits ERROR_WALLET_NOT_FOUND for our UI to display.
        onWalletNotFound: async () => {},
      }),
    ];
  }, []);

  // Errors are handled and shown directly by useWalletConnect via adapter error listeners.
  const handleError = useCallback(() => {}, []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider
        wallets={wallets}
        autoConnect={false}
        localStorageKey="byb-connected-wallet"
        onError={handleError}
      >
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}
