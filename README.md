# Before You Buy

**A plain-language safety check and wallet tracker for Solana tokens, built for people who are new to crypto.**

Paste any Solana token address (or tap a trending one) and in a few seconds you get a traffic-light verdict — **Looks OK**, **Be careful**, or **High risk** — with a one-sentence reason, a 0–100 safety score, and every check explained in everyday words. Connect your Solana wallet (or paste addresses) to track multiple wallets, see live SOL and SPL balances, USD values, 24h changes, and safety verdicts for every holding at once.

Built for the Superteam x CoinGecko **"Long Tail: Consumer Apps with CoinGecko Data"** track.

> Powered by [CoinGecko API](https://www.coingecko.com/en/api). Not financial advice.

## Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/home.png" alt="Home" width="220" /></td>
    <td align="center"><img src="docs/screenshots/verdict.png" alt="Token verdict" width="220" /></td>
    <td align="center"><img src="docs/screenshots/wallet-connect.png" alt="Wallet connect" width="220" /></td>
    <td align="center"><img src="docs/screenshots/wallet.png" alt="Wallet tracker" width="220" /></td>
  </tr>
  <tr>
    <td align="center">Home</td>
    <td align="center">Token verdict</td>
    <td align="center">Wallet connect</td>
    <td align="center">Wallet tracker</td>
  </tr>
</table>

## Features

- **One clear verdict** – traffic-light result (**Looks OK**, **Be careful**, **High risk**), 0–100 safety score, and the single most important reason.
- **"What we checked"** – trading money (liquidity), sell trap (honeypot), creator powers (mint and freeze authority), top-10 holder concentration, developer holdings, buy/sell pressure, price swings, pool age, and GeckoTerminal trust score. Every check includes a plain-English *"What does this mean?"* explainer.
- **30-day price chart** and **top-10 holder bars**, plus key stats and links to CoinGecko, GeckoTerminal, and the project website.
- **Wallet tracker & wallet connect** – connect Phantom, Solflare, or other Solana wallets (Mobile Wallet Adapter in the Android APK, Wallet Standard on web) or paste any public address. Save and switch between multiple wallets locally; view total USD value, 24h change, SOL balance, SPL/Token-2022 holdings, and a per-token safety verdict with *"X need a closer look"*.
- **Watchlist** – save tokens per device with no sign-up required, and re-check them anytime with fresh data.
- **Shareable results** – every token check has a shareable link (`?token=ADDRESS`) on web and uses the native share sheet on Android.
- **Recently checked by others** – live feed of tokens recently checked by other users.
- **Android app (APK)** – installable Capacitor 9 Android app with a floating glass bottom tab bar, edge-to-edge safe areas, hardware back-button navigation, native sharing, and Mobile Wallet Adapter support.

## Design

The interface uses a **liquid-glass** visual style based on the `soft-glass` design system from [TrustOtc/awesome-mobile-design-md](https://github.com/TrustOtc/awesome-mobile-design-md) (`design-md/soft-glass.md`): translucent frosted cards with backdrop blur, layered soft diffused shadows, floating glass header and mobile tab bar, crisp high-contrast ink over pastel ambient gradients, and responsive spring-like press feedback (`src/index.css`).

## How the CoinGecko API is used

All market, metadata, pricing, and onchain risk signals come from the **CoinGecko Pro API** (onchain / GeckoTerminal endpoints) on the Solana network. Calls are made **only from the server** (Zoho Catalyst `token_check` function, or the Supabase Edge Function fallback), so the API key never reaches the browser or APK.

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/networks/solana/tokens/{address}?include=top_pools` | Token check: name, symbol, price, market cap, 24h volume, main pools, liquidity, 24h buys/sells, 24h price change, pool age |
| `GET /onchain/networks/solana/tokens/{address}/info` | Token check & wallet/portfolio verdicts: mint and freeze authority, honeypot flag, GT score, holder count, top-10 holder share, developer holdings, website and socials |
| `GET /onchain/networks/solana/tokens/{address}/top_holders?holders=10` | Token check: top-10 holder bars |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/day?limit=30&token={address}` | Token check: 30-day price chart and 7-day change |
| `GET /onchain/networks/solana/trending_pools?include=base_token&page=1&duration=24h` | Home screen: *"Trending right now"* chips |
| `GET /onchain/wallets/{address}/balances?networks=solana` | `portfolio` & `wallet` actions: prices, names, 24h change, liquidity, and fallback wallet holdings |
| `GET /onchain/networks/solana/tokens/multi/{addresses}` | `portfolio` & `wallet` actions: batched metadata, prices, liquidity, and logos for SPL tokens (including tokens not returned by the wallet balances endpoint) |
| `GET /onchain/simple/networks/solana/token_price/{addresses}?include_24hr_price_change=true` | `portfolio` action: SOL price and 24h price change for SOL and tokens priced via `tokens/multi` |
| `GET /onchain/wallets/{address}/pnl?networks=solana` | `wallet` action: unrealized and realized wallet PnL |

The raw signals are converted into plain-language checks (`good` / `warn` / `bad`) and a score (100 minus penalties). A honeypot flag or no trading pools always produces **High risk**; any red check caps the verdict at **Be careful**.

> Powered by [CoinGecko API](https://www.coingecko.com/en/api).

## How Solana is used

- **Solana wallet connect**:
  - **Android APK**: connects directly to installed Solana wallet apps (such as Phantom or Solflare) via **Mobile Wallet Adapter (MWA)** (`@solana-mobile/wallet-adapter-mobile`).
  - **Web**: auto-detects installed browser wallets (Phantom, Solflare, Backpack, etc.) through the **Wallet Standard** (`@solana/wallet-adapter-react`).
  - **Paste-address fallback**: users without a wallet extension or app can paste any Solana public address.
  - Strictly read-only — only the public key is read; the app never asks to sign or send a transaction.
- **Wallet tracker (`portfolio` action)**:
  - Users can save and switch between **several wallets** (up to 10) in local storage, whether connected or pasted.
  - On each load/refresh, the backend reads live **SOL** (native + wrapped SOL) and **SPL / Token-2022** token balances directly from **Solana RPC** (`getBalance` and `getTokenAccountsByOwner` for both the standard SPL Token Program and Token-2022 Program).
  - Balances are paired with CoinGecko USD prices, 24h change, and per-token safety verdicts (`Looks OK`, `Be careful`, `High risk`). Tapping any holding opens its full safety report.
- **Solana onchain data**:
  - Every token and wallet analysed lives on **Solana mainnet**; inputs are validated as Solana base58 public keys.
  - Checks Solana-specific token risks: **SPL mint authority** (can the creator print unlimited supply?) and **freeze authority** (can the creator lock tokens in your wallet?), alongside DEX liquidity across Solana pools (Raydium, Meteora, Orca, Pump.fun, etc.).

## Backend

The front end talks to the backend through `src/lib/backend.ts`: it calls `VITE_API_BASE` if set, and falls back to the Supabase Edge Function (`${VITE_SUPABASE_URL}/functions/v1/token-check`) if unset.

The primary backend is the **Zoho Catalyst Advanced I/O (Node.js 20)** function `token_check` in [`server/catalyst/`](server/catalyst/README.md):

- **Public URL**: `https://jebus-937904618.development.catalystserverless.com/server/token_check/`
- **Protocol**: `POST` JSON `{ "action": "...", "address": "..." }`

| Action | Request body | What it returns |
| --- | --- | --- |
| `check` | `{"action":"check","address":"<mint>"}` | Full token report: token metadata, verdict & score, explained checks, 30-day OHLCV chart, top-10 holders, 24h activity |
| `trending` | `{"action":"trending"}` | Up to 8 trending Solana tokens for the home screen chips |
| `wallet` | `{"action":"wallet","address":"<owner>"}` | CoinGecko wallet scan with balances, PnL, and per-token quick verdicts |
| `portfolio` | `{"action":"portfolio","address":"<owner>"}` | Wallet tracker data: SOL + SPL/Token-2022 balances from Solana RPC enriched with CoinGecko prices, 24h change, and per-token verdicts |

See [`server/catalyst/README.md`](server/catalyst/README.md) for deployment, CORS, and smoke-test instructions.

```
Browser / Android APK (React 19 + Vite 8 + Tailwind + Capacitor 9)
   │  VITE_API_BASE (set to the Zoho Catalyst function URL) or, when unset, the Supabase Edge Function
   ├── Zoho Catalyst `token_check`  ──►  CoinGecko Pro API (Solana onchain data)
   │      COINGECKO_API_KEY (secret)     Solana RPC (SOL + SPL / Token-2022 balances)
   │      SOLANA_RPC_URL (optional)
   └── Supabase Postgres (optional / community features)
          token_checks      public read-only "Recently checked by others" feed
          watchlist_items   per-device watchlist via RPCs keyed by a random device id
```

## Setup

1. **Install dependencies and configure environment**
   ```bash
   npm install
   cp .env.example .env
   ```
   Edit `.env` (never commit it — `.env` is gitignored and `.env.example` contains placeholders only):
   - `VITE_API_BASE`: set to `https://jebus-937904618.development.catalystserverless.com/server/token_check/` to use the hosted Zoho Catalyst backend (or your own Catalyst deployment). Leave empty to fall back to the Supabase Edge Function built from `VITE_SUPABASE_URL`.
   - `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`: your Supabase project URL and public anon key (used for the "Recently checked by others" feed, the per-device watchlist, and as the fallback backend if `VITE_API_BASE` is unset).
   - `VITE_SOLANA_RPC_URL` *(optional)*: Solana RPC URL used by the client wallet adapter to identify the cluster (defaults to `https://api.mainnet-beta.solana.com`; no transactions are sent).

2. **Server-side environment variables** *(never put these in `VITE_` variables)*
   Configure on Zoho Catalyst (`token_check` function environment variables) or Supabase Edge Function secrets:
   - `COINGECKO_API_KEY` *(required)*: your CoinGecko Pro / Analyst API key.
   - `SOLANA_RPC_URL` *(optional)*: Solana mainnet RPC endpoint used by the `portfolio` action to read SOL and SPL/Token-2022 balances. Defaults to `https://api.mainnet-beta.solana.com`; a dedicated RPC provider (Helius, QuickNode, Triton, etc.) is recommended for production to avoid public rate limits.

3. **Supabase database** *(if self-hosting the feed, watchlist, or fallback edge function)*
   Apply the schema in `supabase/migrations` to create `token_checks`, `watchlist_items`, and the `watchlist_list`, `watchlist_add`, `watchlist_remove`, and `get_coingecko_key` functions (with Row Level Security enabled), and deploy `supabase/functions/token-check`.

4. **Run locally**
   ```bash
   npm run dev
   ```

## Android app (APK)

The same codebase ships as a **Capacitor 9** Android APK with a floating glass bottom navigation bar, edge-to-edge safe areas, hardware back-button support (back to the first tab, then home, then exit), the native Android share sheet, and **Solana Mobile Wallet Adapter (MWA)** so users can connect Phantom, Solflare, or other installed wallet apps straight from the APK (with pasted addresses as a fallback).

Because `android/` is generated by Capacitor, two scripts run after `npx cap sync android` (GitHub Actions does the same on every push to `main`, then publishes `before-you-buy.apk` to [Releases](../../releases)):

- [`scripts/generate-android-icons.mjs`](scripts/generate-android-icons.mjs) runs `@capacitor/assets generate --android` from the source art in [`resources/`](resources/) (icon, adaptive foreground/background, and splash screens) so the launcher icon survives a fresh `cap add` / `cap sync`.
- [`scripts/patch-android-mwa.mjs`](scripts/patch-android-mwa.mjs) adds the `<queries>` entry for the `solana-wallet:` URI scheme to `AndroidManifest.xml` (required for Android 11+ package visibility) and a localhost-only cleartext network-security config for the MWA WebSocket.

To build locally (requires JDK 21 and the Android SDK):

```bash
npm run build
npx cap add android            # first time only
npx cap sync android
node scripts/generate-android-icons.mjs
node scripts/patch-android-mwa.mjs
cd android && ./gradlew assembleDebug
# Output: android/app/build/outputs/apk/debug/app-debug.apk
```

## Demo video script

See [`docs/demo-script.md`](docs/demo-script.md) for the full **3-minute demo video script** with timestamps, on-screen cues, and narration covering the home screen, token safety verdict, wallet connect, multi-wallet tracker, watchlist, and CoinGecko API attribution.

## Built since 1 December

All code in this repository was built from **1 December 2026** onwards for the Superteam x CoinGecko hackathon:

- **Token safety check & plain-language scoring engine** – traffic-light verdicts, 0–100 score, explained checks with *"What does this mean?"* expanders, 30-day price chart, top-10 holder bars, shareable links, per-device watchlist, and recently checked feed.
- **Solana wallet connect** – Mobile Wallet Adapter (MWA) inside the Android APK (`scripts/patch-android-mwa.mjs` manifest patch), Wallet Standard auto-detection for Phantom/Solflare on web, and a paste-address fallback.
- **Multi-wallet tracker (`portfolio` action)** – save and switch between multiple wallets in local storage, reading live SOL and SPL/Token-2022 balances from Solana RPC and combining them with CoinGecko prices, 24h changes, and per-token safety verdicts.
- **Liquid-glass UI redesign** – frosted glass cards, floating navigation bars, and accessible motion based on `TrustOtc/awesome-mobile-design-md` `soft-glass`.
- **Zoho Catalyst backend (`server/catalyst`)** – Node.js 20 Advanced I/O `token_check` function supporting `check`, `trending`, `wallet`, and `portfolio`, with seamless fallback to the Supabase Edge Function.
- **Android APK & CI** – Capacitor 9 shell, native back button & share sheet, and automated GitHub Releases APK builds.
- **Screenshots & demo script** – real mobile screenshots in [`docs/screenshots/`](docs/screenshots/) and a 3-minute walkthrough script in [`docs/demo-script.md`](docs/demo-script.md).

## Tech

React 19, TypeScript, Vite 8, Tailwind CSS, Porsche Design System, `@solana/web3.js`, `@solana/wallet-adapter-react`, `@solana-mobile/wallet-adapter-mobile`, Capacitor 9 (Android), Zoho Catalyst (Node.js 20 Advanced I/O), Supabase (Postgres, Edge Functions), CoinGecko Pro API.

## Disclaimer

Before You Buy provides general information only and is not financial advice. Always do your own research.
