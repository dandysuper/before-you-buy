# Before You Buy

**A plain-language safety check for Solana tokens, built for people who are new to crypto.**

Paste any Solana token address (or tap a trending one) and in a few seconds you get a traffic-light verdict, **Looks OK**, **Be careful** or **High risk**, with a one-sentence reason, a 0-100 safety score and every check explained in everyday words. Connect Phantom or Solflare to scan every token in your wallet at once.

Built for the Superteam x CoinGecko **"Long Tail: Consumer Apps with CoinGecko Data"** track.

> Data provided by [CoinGecko](https://www.coingecko.com/en/api). Not financial advice.

## Screenshots

| Home | Token verdict | Wallet scan |
| --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Verdict](docs/screenshots/verdict.png) | ![Wallet](docs/screenshots/wallet.png) |

_Placeholders: add screenshots to `docs/screenshots/` before submitting._

## Features

- **One clear verdict** – traffic-light result, safety score and the single most important reason.
- **"What we checked"** – trading money (liquidity), can-you-sell (honeypot), creator powers (mint and freeze authority), top holder concentration, developer holdings, buy/sell pressure, price swings, pool age and the GeckoTerminal trust score. Every check has a "What does this mean?" explainer.
- **30-day price chart** and **top-10 holder bars**.
- **Wallet check** – connect Phantom / Solflare or paste any address; see value, today's change and a verdict for every holding plus "X need a closer look".
- **Watchlist** saved per device, no sign-up needed.
- **Shareable results** – every check has a link (`?token=ADDRESS`).
- **Recently checked by others** – a live feed of what the community is looking at.
- **Android app** – installable APK with Material 3 bottom navigation and the native share sheet.

## How the CoinGecko API is used

All market data comes from the CoinGecko Pro API (onchain / GeckoTerminal endpoints) on the Solana network. Calls are made **only from a Supabase Edge Function**, so the API key never reaches the browser.

| Endpoint | Used for |
| --- | --- |
| `GET /onchain/networks/solana/tokens/{address}?include=top_pools` | Name, symbol, price, market cap, 24h volume, main pools, liquidity, buys/sells, price changes, pool age |
| `GET /onchain/networks/solana/tokens/{address}/info` | Mint and freeze authority, honeypot flag, GT score, holder count, top-10 holder share, developer holdings, website and socials |
| `GET /onchain/networks/solana/tokens/{address}/top_holders` | Top-10 holder bars |
| `GET /onchain/networks/solana/pools/{pool}/ohlcv/day` | 30-day price chart |
| `GET /onchain/networks/solana/trending_pools?include=base_token` | "Trending right now" chips |
| `GET /onchain/networks/solana/tokens/multi/{addresses}` | Logos and liquidity for wallet holdings |
| `GET /onchain/wallets/{address}/balances?networks=solana` | Tokens held in a wallet, with value |
| `GET /onchain/wallets/{address}/pnl?networks=solana` | Gain or loss for the wallet |

The raw signals are turned into simple checks (`good` / `warn` / `bad`) and a score (100 minus penalties). A honeypot flag or no trading pools always means **High risk**; any red check caps the verdict at **Be careful**.

## How Solana is used

- Every token and wallet analysed lives on **Solana mainnet**; addresses are validated as Solana base58 public keys.
- Solana-specific risks are checked: **SPL mint authority** (can the creator print more?) and **freeze authority** (can the creator lock your tokens?), plus liquidity on Solana DEX pools (Raydium, Meteora, Orca, Pump.fun etc.).
- **Wallet connect**: Phantom and Solflare are connected through their injected Solana providers. Only the public key is read, the app never asks to sign or send a transaction.

## Architecture

```
Browser / Android app (React + Vite + Porsche Design System, Capacitor)
   │  anon key only
   ├── Supabase Edge Function `token-check`  ──►  CoinGecko Pro API
   │      reads COINGECKO_API_KEY (secret)       (Solana onchain data)
   │      writes each verdict to `token_checks`
   └── Supabase Postgres
          token_checks      public read-only feed
          watchlist_items   accessed only via RPCs keyed by a random device id
```

## Setup

1. **Install**
   ```bash
   npm install
   cp .env.example .env   # fill in your Supabase URL and anon key
   ```
2. **Database** – create the `token_checks` and `watchlist_items` tables and the `watchlist_list`, `watchlist_add`, `watchlist_remove` and `get_coingecko_key` functions (see `supabase/migrations`). Row level security is enabled on both tables.
3. **CoinGecko key (server side only)** – either
   - set an Edge Function secret: `COINGECKO_API_KEY=CG-...`, or
   - store it in Supabase Vault as `coingecko_api_key` (read by the service-role-only `get_coingecko_key()` function).
4. **Deploy the edge function** in `supabase/functions/token-check` (JWT verification on).
5. **Run** `npm run dev` and open the local URL.

Never commit `.env`; it is ignored by git.

## Android app (APK)

The same app ships as an Android APK built with Capacitor, following Material 3 patterns: a bottom navigation bar on phones, edge-to-edge safe areas, the hardware back button (back to the first tab, then home, then exit), and the native Android share sheet. Browser wallet extensions are not available inside the APK, so the wallet check uses a pasted address.

Every push to `main` runs `.github/workflows/android-apk.yml`, which builds a debug APK and publishes `before-you-buy.apk` to [Releases](../../releases). To build locally (needs Java 21 and the Android SDK):

```bash
npm run build
npx cap add android   # first time only
npx cap sync android
cd android && ./gradlew assembleDebug
```

## 3-minute demo script

| Time | What to show | What to say |
| --- | --- | --- |
| 0:00 – 0:20 | Home page | "New crypto buyers get rugged because token data is written for traders. Before You Buy turns CoinGecko data into one answer anyone can understand." |
| 0:20 – 1:00 | Tap a trending token (e.g. BONK) | "One verdict, a score and the main reason. Below, every check in plain words, tap *What does this mean?* to learn." Show chart and holder bars. |
| 1:00 – 1:40 | Paste a fresh meme token address | "Here it's *Be careful*: little trading money and a few wallets hold most of it. That's exactly what a newcomer needs to know before buying." |
| 1:40 – 2:10 | Tap Watch, then Share result | "Keep an eye on it or send the link to a friend who's about to buy." Open the Watchlist tab. |
| 2:10 – 2:45 | My wallet → Connect Phantom | "Scan everything you already hold. Value, today's change and a verdict for each, with *X need a closer look* at the top." Open one holding. |
| 2:45 – 3:00 | Footer / How it works | "All data from the CoinGecko API, key kept on the server, built on Solana. Before You Buy: check first, then decide." |

## Built during the hackathon

All code in this repository (edge function, database schema, scoring logic and UI) was written from **1 December** onwards for this hackathon.

## Tech

React 19, TypeScript, Vite, Tailwind CSS, Porsche Design System, Capacitor (Android), Supabase (Postgres, Edge Functions, Vault), CoinGecko Pro API.

## Disclaimer

Before You Buy provides general information only and is not financial advice. Always do your own research.
