import {
  SolanaMobileWalletAdapter,
  createDefaultAddressSelector,
  createDefaultAuthorizationResultCache,
  createDefaultWalletNotFoundHandler,
} from '@solana-mobile/wallet-adapter-mobile';
import type { Adapter } from '@solana/wallet-adapter-base';
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react';
import { clusterApiUrl } from '@solana/web3.js';
import { useMemo, type ReactNode } from 'react';
import { isAndroidApp } from './native';

// The wallet adapter needs an RPC endpoint to know the cluster. We never send transactions,
// so the public endpoint is fine; override with VITE_SOLANA_RPC_URL if you have your own.
const endpoint = (import.meta.env.VITE_SOLANA_RPC_URL as string | undefined) || clusterApiUrl('mainnet-beta');


export default function SolanaProviders({ children }: { children: ReactNode }) {
  const wallets = useMemo<Adapter[]>(() => {
    // Inside the Android APK (a WebView) the wallet adapter does not add Mobile Wallet Adapter
    // by itself, because it treats WebViews as unsupported. Add it explicitly so the APK can
    // open Phantom / Solflare through MWA. Phantom and Solflare browser extensions are picked
    // up automatically through the Wallet Standard on the web.
    if (!isAndroidApp) return [];
    return [
      new SolanaMobileWalletAdapter({
        addressSelector: createDefaultAddressSelector(),
        appIdentity: {
          name: 'Before You Buy',
          // MWA shows the app identity to the wallet; use the origin the app is served from.
          uri: typeof window !== 'undefined' ? window.location.origin : undefined,
        },
        authorizationResultCache: createDefaultAuthorizationResultCache(),
        cluster: 'mainnet-beta',
        onWalletNotFound: createDefaultWalletNotFoundHandler(),
      }),
    ];
  }, []);

  return (
    <ConnectionProvider endpoint={endpoint}>
      <WalletProvider wallets={wallets} autoConnect={false} localStorageKey="byb-connected-wallet">
        {children}
      </WalletProvider>
    </ConnectionProvider>
  );
}
