interface SolanaProvider {
  isPhantom?: boolean;
  isSolflare?: boolean;
  connect: () => Promise<{ publicKey?: { toString(): string } } | void>;
  disconnect?: () => Promise<void>;
  publicKey?: { toString(): string } | null;
}

declare global {
  interface Window {
    solana?: SolanaProvider;
    phantom?: { solana?: SolanaProvider };
    solflare?: SolanaProvider;
  }
}

export type WalletName = 'Phantom' | 'Solflare';

export function getProvider(name: WalletName): SolanaProvider | null {
  if (name === 'Phantom') return window.phantom?.solana ?? (window.solana?.isPhantom ? window.solana : null);
  return window.solflare ?? null;
}

export async function connectWallet(name: WalletName): Promise<string> {
  const provider = getProvider(name);
  if (!provider) {
    throw new Error(`${name} isn't installed in this browser. You can paste your wallet address instead.`);
  }
  try {
    const res = await provider.connect();
    const key = (res && 'publicKey' in res ? res.publicKey : null) ?? provider.publicKey;
    if (!key) throw new Error('no key');
    return key.toString();
  } catch {
    throw new Error(`The connection to ${name} was cancelled or failed.`);
  }
}

export async function disconnectWallet(name: WalletName) {
  await getProvider(name)?.disconnect?.().catch(() => undefined);
}
