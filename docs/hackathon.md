# Hackathon: Long Tail: Consumer Apps with CoinGecko Data

Listing: https://superteam.fun/earn/listing/long-tail-consumer-apps-with-coingecko-data
(Read on 4 Dec 2026.)

## Key dates (Almaty time, UTC+5)

| What | Listed time | Almaty time |
| --- | --- | --- |
| Submission deadline | 15 Dec 2026, 23:59:59 UTC | **16 Dec 2026, 04:59:59** |
| Claim complimentary Analyst API key (access form) | 12 Dec 2026, 23:59 UTC | **13 Dec 2026, 04:59** |
| Analyst key access ends | 31 Dec 2026 | 31 Dec 2026 |
| Winners announced | 22 Dec 2026 | 22 Dec 2026 |

Projects must be built during the hackathon (from 1 Dec 2026). An existing project may enter only with a new, clearly separate feature built from 1 Dec, which the README must describe.

## Prizes

- 1st: $3,000 USDC + 1-year CoinGecko API Lite plan
- 2nd: $2,000 USDC + 1-year CoinGecko API Lite plan
- 3rd: $1,250 USDC + 1-year CoinGecko API Lite plan
- 4th and 5th: 1-year CoinGecko API Analyst plan only (no USDC)

## Eligibility

- CoinGecko API data must be a core part of the product.
- The project must use Solana: Solana onchain data, or a user connects a Solana wallet, signs a transaction, pays, or uses a Solana program.
- One project, one track.
- Never commit API keys. Leaked keys or fabricated results take an entry out of the running.

## What to submit

- A link to your live app or demo (if there is no UI, link the repo).
- A public GitHub repo.
- A demo video of up to 3 minutes (YouTube, Loom or X), viewable by anyone with the link.
- A README with:
  - setup steps and a `.env.example` (no real keys)
  - a short "How CoinGecko API is used" section
  - a "How Solana is used" section
  - two to four screenshots or GIFs
  - for an existing project, what was built from 1 Dec onwards
- CoinGecko API data attributed wherever it is shown, following the attribution guide.

Not considered: slides or mock-ups without a working build, projects that don't use the API meaningfully, re-skinned templates or Builder Kit recipes, leaked keys, fabricated results.

## Judging criteria

- **Usefulness**: a real problem for a specific user. Would someone use it next week?
- **CoinGecko data at work**: the data drives the product, and it is used well.
- **Execution**: it works end to end, and a judge can run it from the README.
- **Solana integration**: meaningful use of Solana (onchain data, wallets, payments, programs, Actions or Blinks).
- **Design and demo**: clear UX and a clear 3-minute story.

Track lens: could someone new to crypto use it without help?

## Attribution rules

The brand attribution guide (https://brand.coingecko.com/resources/attribution-guide) asks for text such as
"Data provided by CoinGecko" (or "Powered by CoinGecko API"), linked to https://www.coingecko.com/en/api,
placed close to the data. Onchain (GeckoTerminal) data can be credited as "On-chain data provided by GeckoTerminal"
or "Powered by CoinGecko API". Don't imply partnership or endorsement.

## Where this project stands (4 Dec 2026)

Before You Buy is a React + Vite web app wrapped as an Android APK with Capacitor 9. It is a plain-language
safety check for Solana tokens: paste a token address or connect/paste a wallet and get a traffic-light verdict,
a 0-100 score and explained checks. All CoinGecko calls go through the Supabase Edge Function `token-check`,
which keeps the API key on the server.

Checked on 4 Dec 2026:
- Local Android debug build works (`/home/box/android-env.sh`, JDK 21, Gradle 9.8.2, AGP 9.4.1, compileSdk/targetSdk 37, minSdk 26).
- The deployed edge function answers live CoinGecko data: `{"action":"check"}` for BONK returned HTTP 200 with a verdict.

### Gap list: what is still needed to qualify

- [ ] **Screenshots**: README links `docs/screenshots/{home,verdict,wallet}.png`, but the folder doesn't exist. Add 2-4 real screenshots or GIFs of the app (web and/or APK).
- [ ] **Demo video**: no demo video yet. Record a video of 3 minutes or less (script in the README) and publish it on YouTube, Loom or X.
- [ ] **Live app link**: there's no hosted web version; the only downloadable build is the APK on GitHub Releases. Deploy the web app (e.g. Vercel/Netlify) or submit the APK release link as the demo link.
- [ ] **Analyst API key**: confirm Dan has claimed the complimentary Analyst key by **13 Dec 2026, 04:59 Almaty**, and that the edge function secret / Vault entry `coingecko_api_key` uses it.
- [ ] **`.env.example` placeholders**: it contains a real Supabase project URL and anon key. They are designed to be public (protected by row level security), but replacing them with placeholders matches the "no real keys" wording. `package-lock.json` is also not committed, so `npm install` isn't reproducible.
- [ ] **Solana integration depth**: it currently uses Solana onchain data plus wallet connect (public key only, browser extensions only, so the APK uses pasted addresses). Consider deepening it, e.g. Mobile Wallet Adapter for in-APK wallet connect, or a Blink/Action, to strengthen this judging criterion.
- [ ] **Lint**: `npm run lint` reports errors (React hooks rules in `src/App.tsx` and `src/lib/useWatchlist.ts`, unused vars in the edge function, and it lints generated files under `android/`). They don't block the build, but fixing them helps "Execution".
- [ ] **Attribution**: "Data provided by CoinGecko" with a link is present on the home, report and wallet screens. Make sure it shows near every data block in screenshots and the demo.
- [x] Public repo, README with "How CoinGecko API is used" and "How Solana is used", demo script, "Built during the hackathon" note.
