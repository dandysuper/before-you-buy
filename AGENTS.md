# Before You Buy: agent notes

Hackathon entry for Superteam x CoinGecko **"Long Tail: Consumer Apps with CoinGecko Data"**.
Deadline: **16 Dec 2026, 04:59:59 Almaty (UTC+5)** = 15 Dec 2026, 23:59:59 UTC.
Full requirements and gap list: `docs/hackathon.md`.

Goal: a plain-language safety check for Solana tokens (verdict, score, explained checks, wallet scan),
powered by CoinGecko onchain data, usable by someone new to crypto.

## Stack

- Web: React 19 + TypeScript + Vite + Tailwind (`src/`)
- Backend: Supabase Edge Function `supabase/functions/token-check` (proxies CoinGecko Pro onchain API; key stays server side)
- Android: Capacitor 9 shell (`android/`, generated, gitignored)

## Build commands

```bash
. /home/box/android-env.sh      # JDK 21 + ANDROID_HOME=/home/box/Android/Sdk
npm install
npm run build                   # tsc -b && vite build -> dist/
npm run lint
npx cap add android             # first time only (android/ is gitignored)
npx cap sync android
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
cd android && ./gradlew testDebugUnitTest
```

CI (`.github/workflows/android-apk.yml`) builds the APK on every push to `main` and publishes it to Releases.

## Rules

- Never commit API keys or secrets (`.env` is gitignored; keep `.env.example` free of real keys).
- Show "Data provided by CoinGecko" (linked to https://www.coingecko.com/en/api) wherever CoinGecko data is displayed.
- Keep the README sections "How CoinGecko API is used" and "How Solana is used" accurate.
- Don't push directly to `main`; use a branch.
