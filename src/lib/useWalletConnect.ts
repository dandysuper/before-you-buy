import { SolanaMobileWalletAdapterWalletName } from '@solana-mobile/wallet-adapter-mobile';
import { WalletReadyState, type WalletError } from '@solana/wallet-adapter-base';
import { useWallet } from '@solana/wallet-adapter-react';
import type { PublicKey } from '@solana/web3.js';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isAndroidApp } from './native';

export interface ConnectOption {
  name: string;
  label: string;
  icon: string | null;
  installed: boolean;
  kind: 'mwa' | 'extension';
}

export interface ConnectedWalletResult {
  address: string;
  walletName: string | null;
  attemptId: number;
}

interface PendingAttempt {
  name: string;
  attemptId: number;
  needsDisconnect: boolean;
}

const CONNECT_TIMEOUT_MS = 45_000;
const SELECT_TIMEOUT_MS = 2_000;

function classifyWalletError(err: unknown, isMwa: boolean): string {
  const codes: Array<string | number> = [];
  const names: string[] = [];
  const messages: string[] = [];
  const seen = new Set<unknown>();

  let cur: unknown = err;
  for (let depth = 0; depth < 6 && cur != null && !seen.has(cur); depth++) {
    seen.add(cur);
    if (typeof cur === 'object') {
      const obj = cur as { code?: unknown; name?: unknown; message?: unknown; error?: unknown; cause?: unknown };
      if (typeof obj.code === 'string' || typeof obj.code === 'number') codes.push(obj.code);
      if (typeof obj.name === 'string') names.push(obj.name);
      if (typeof obj.message === 'string') messages.push(obj.message);
      cur = obj.error ?? obj.cause ?? null;
    } else if (typeof cur === 'string') {
      messages.push(cur);
      break;
    } else {
      break;
    }
  }

  const combined = messages.join(' ');

  if (codes.includes('ERROR_WALLET_NOT_FOUND')) {
    return 'No Solana wallet app was found on this phone. Install Phantom or Solflare, or paste your wallet address below.';
  }
  if (codes.includes('ERROR_LOOPBACK_ACCESS_BLOCKED')) {
    return 'Your device blocked the local connection to your wallet app. You can paste your public wallet address below instead.';
  }
  if (codes.includes('ERROR_SECURE_CONTEXT_REQUIRED')) {
    return 'Connecting a wallet app requires a secure (HTTPS) connection. You can paste your wallet address below instead.';
  }
  if (codes.includes('ERROR_SESSION_TIMEOUT') || /timed?\s*out/i.test(combined)) {
    return 'Your wallet took too long to respond. Try again, or paste your wallet address below.';
  }
  if (
    codes.includes('ERROR_ASSOCIATION_CANCELLED') ||
    codes.includes('ERROR_SESSION_CLOSED') ||
    codes.includes(-1) ||
    /reject|declin|cancel|closed|denied|abort/i.test(combined)
  ) {
    return 'The connection was cancelled in your wallet. Tap again to try again, or paste your address below.';
  }
  if (names.includes('WalletNotReadyError') || /not installed|not ready|not detected/i.test(combined)) {
    return 'That wallet is not installed in this browser yet. Install it first, or paste your wallet address below.';
  }
  return isMwa
    ? 'We could not connect to your wallet app. Make sure a Solana wallet like Phantom or Solflare is installed, or paste your address below.'
    : 'We could not connect to that wallet. Try again, or paste your wallet address below.';
}

/**
 * Wallets a newcomer can connect:
 *  - Android APK: Mobile Wallet Adapter (opens the installed Solana wallet app, e.g. Phantom / Solflare)
 *  - Web: Wallet Standard wallets detected in the browser (Phantom, Solflare, Backpack, ...)
 * Only the public address is read. The app never asks to sign or send anything.
 */
export function useWalletConnect(onConnected?: (result: ConnectedWalletResult) => void) {
  const { wallets, select, disconnect, wallet, publicKey, connecting, connected } = useWallet();
  const [pending, setPending] = useState<PendingAttempt | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onConnectedRef = useRef(onConnected);
  useEffect(() => {
    onConnectedRef.current = onConnected;
  }, [onConnected]);

  const attemptSeq = useRef(0);
  const activeAttemptId = useRef<number | null>(null);
  const disconnectStartedFor = useRef<number | null>(null);
  const connectStartedFor = useRef<number | null>(null);
  const activeCleanup = useRef<(() => void) | null>(null);

  // Clean up any in-flight listeners/timers on unmount only (not when `wallets` array updates
  // mid-connection, because MWA emits `readyStateChange` right before `connect`).
  useEffect(() => {
    return () => {
      activeAttemptId.current = null;
      activeCleanup.current?.();
      activeCleanup.current = null;
    };
  }, []);

  const options: ConnectOption[] = useMemo(() => {
    const byName = new Map<string, ConnectOption>();
    for (const w of wallets) {
      const isMwa = w.adapter.name === SolanaMobileWalletAdapterWalletName;
      if (isAndroidApp && !isMwa) continue;
      if (!isAndroidApp && isMwa) {
        if (typeof navigator === 'undefined' || !/android/i.test(navigator.userAgent)) continue;
      }
      const next: ConnectOption = {
        name: w.adapter.name,
        label: isMwa ? 'Connect wallet app' : w.adapter.name,
        icon: typeof w.adapter.icon === 'string' ? w.adapter.icon : null,
        installed: w.readyState === WalletReadyState.Installed || isMwa,
        kind: isMwa ? 'mwa' : 'extension',
      };
      const prev = byName.get(next.name);
      if (!prev || (!prev.installed && next.installed)) {
        byName.set(next.name, next);
      }
    }
    return [...byName.values()].sort((a, b) => Number(b.installed) - Number(a.installed));
  }, [wallets]);

  // Drive the connect state machine:
  // 1) If the target adapter is already connected, disconnect first so the wallet prompts fresh.
  // 2) Select the target wallet in WalletProvider and wait for `wallet` to update.
  // 3) Call adapter.connect() and wait for connect/error/disconnect events (needed because
  //    @solana-mobile/wallet-adapter-mobile@2.3.0's connect() does not await its internal #connect()).
  useEffect(() => {
    if (!pending) return;
    if (activeAttemptId.current !== pending.attemptId) return;

    const target = wallets.find((w) => w.adapter.name === pending.name);
    if (!target) {
      const id = window.setTimeout(() => {
        if (activeAttemptId.current !== pending.attemptId) return;
        activeAttemptId.current = null;
        setPending(null);
        setError('That wallet is no longer available. Try again, or paste your wallet address below.');
      }, 0);
      return () => window.clearTimeout(id);
    }

    // Step 1: Disconnect first if this adapter is already connected.
    if (pending.needsDisconnect) {
      if (disconnectStartedFor.current === pending.attemptId) return;
      disconnectStartedFor.current = pending.attemptId;
      void target.adapter
        .disconnect()
        .catch(() => {
          // Ignore disconnect failures and continue with a fresh connection attempt.
        })
        .finally(() => {
          if (activeAttemptId.current !== pending.attemptId) return;
          // Advance on the next macrotask so WalletProvider's disconnect listener has flushed
          // setWalletName(null) and produced a fresh `select` callback.
          window.setTimeout(() => {
            if (activeAttemptId.current !== pending.attemptId) return;
            setPending((prev) =>
              prev && prev.attemptId === pending.attemptId ? { ...prev, needsDisconnect: false } : prev,
            );
          }, 0);
        });
      return;
    }

    // Step 2: Select the wallet in WalletProvider if it is not selected yet.
    if (!wallet || wallet.adapter.name !== pending.name) {
      select(pending.name as Parameters<typeof select>[0]);
      const selectTimer = window.setTimeout(() => {
        if (activeAttemptId.current !== pending.attemptId) return;
        activeAttemptId.current = null;
        setPending(null);
        setError('We could not open that wallet. Try again, or paste your wallet address below.');
      }, SELECT_TIMEOUT_MS);
      return () => window.clearTimeout(selectTimer);
    }

    // Step 3: Start connecting once for this attemptId.
    if (connectStartedFor.current === pending.attemptId) return;
    connectStartedFor.current = pending.attemptId;

    const adapter = wallet.adapter;
    const attemptId = pending.attemptId;
    const isMwa = adapter.name === SolanaMobileWalletAdapterWalletName;
    let settled = false;

    const cleanup = () => {
      window.clearTimeout(timeoutId);
      adapter.off('connect', handleConnect);
      adapter.off('error', handleError);
      adapter.off('disconnect', handleDisconnect);
      if (activeCleanup.current === cleanup) activeCleanup.current = null;
    };

    const finishSuccess = (pk: PublicKey) => {
      if (settled || activeAttemptId.current !== attemptId) return;
      settled = true;
      activeAttemptId.current = null;
      cleanup();
      setPending(null);
      setError(null);
      onConnectedRef.current?.({
        address: pk.toBase58(),
        walletName: isMwa ? 'wallet app' : adapter.name,
        attemptId,
      });
    };

    const finishError = (err: unknown) => {
      if (settled || activeAttemptId.current !== attemptId) return;
      settled = true;
      activeAttemptId.current = null;
      cleanup();
      setPending(null);
      setError(classifyWalletError(err, isMwa));
    };

    const handleConnect = (pk: PublicKey) => {
      finishSuccess(pk);
    };

    const handleError = (err: WalletError) => {
      finishError(err);
    };

    const handleDisconnect = () => {
      if (settled || activeAttemptId.current !== attemptId) return;
      settled = true;
      activeAttemptId.current = null;
      cleanup();
      setPending(null);
      setError('The wallet connection was closed before it finished. Try again, or paste your address below.');
    };

    const timeoutId = window.setTimeout(() => {
      if (settled || activeAttemptId.current !== attemptId) return;
      settled = true;
      activeAttemptId.current = null;
      cleanup();
      setPending(null);
      setError('Your wallet did not respond in time. Try again, or paste your wallet address below.');
      if (isMwa) {
        void adapter.disconnect().catch(() => {});
      }
    }, CONNECT_TIMEOUT_MS);

    adapter.on('connect', handleConnect);
    adapter.on('error', handleError);
    adapter.on('disconnect', handleDisconnect);
    activeCleanup.current = cleanup;

    void adapter
      .connect()
      .then(() => {
        if (settled || activeAttemptId.current !== attemptId) return;
        if (adapter.publicKey) {
          finishSuccess(adapter.publicKey);
          return;
        }
        // MWA's connect() resolves before #connect() finishes while adapter.connecting is true.
        if (isMwa || adapter.connecting) return;

        settled = true;
        activeAttemptId.current = null;
        cleanup();
        setPending(null);
        setError('No wallet address was shared. Approve the prompt in your wallet, or paste your address below.');
      })
      .catch((err: unknown) => {
        finishError(err);
      });
  }, [pending, wallet, wallets, select]);

  const connectTo = useCallback(
    (name: string) => {
      if (activeAttemptId.current !== null) return;
      setError(null);

      const target = wallets.find((w) => w.adapter.name === name);
      if (!target) {
        setError('That wallet is not available right now. You can paste your wallet address below instead.');
        return;
      }
      const isMwa = target.adapter.name === SolanaMobileWalletAdapterWalletName;
      if (
        !isMwa &&
        target.readyState !== WalletReadyState.Installed &&
        target.readyState !== WalletReadyState.Loadable
      ) {
        setError(
          `${target.adapter.name} is not installed in this browser yet. Install it first, or paste your wallet address below.`,
        );
        return;
      }

      const attemptId = ++attemptSeq.current;
      activeAttemptId.current = attemptId;
      const needsDisconnect =
        target.adapter.connected || (wallet?.adapter.name === name && connected);
      setPending({ name, attemptId, needsDisconnect });
    },
    [wallets, wallet, connected],
  );

  const cancelConnect = useCallback(() => {
    activeAttemptId.current = null;
    activeCleanup.current?.();
    activeCleanup.current = null;
    setPending(null);
    setError(null);
    if (wallet?.adapter.name === SolanaMobileWalletAdapterWalletName) {
      void wallet.adapter.disconnect().catch(() => {});
    }
  }, [wallet]);

  const clearError = useCallback(() => setError(null), []);

  const address = publicKey ? publicKey.toBase58() : null;
  const rawName = wallet?.adapter.name ?? null;
  const walletName = rawName === SolanaMobileWalletAdapterWalletName ? 'wallet app' : rawName;

  return {
    options,
    connectTo,
    cancelConnect,
    connecting: connecting || pending !== null,
    connectingName: pending?.name ?? null,
    address,
    walletName,
    disconnect,
    error,
    clearError,
  };
}
