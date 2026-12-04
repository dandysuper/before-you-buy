# Before You Buy: Zoho Catalyst backend (`token_check`)

This is the Supabase Edge Function `supabase/functions/token-check` ported to a **Zoho Catalyst Advanced I/O (Node.js 20)** function.
It speaks the same JSON protocol, so the app only needs to point `VITE_API_BASE` at the Catalyst URL.

- **Project:** jebus (`104901000000055001`), Development environment, org `937904618`
- **Public URL:** https://jebus-937904618.development.catalystserverless.com/server/token_check/
- **Function ID:** `104901000000216001`

## API contract

`POST` with a JSON body:

| Body | Returns |
| --- | --- |
| `{"action":"check","address":"<mint>"}` | `{ token, verdict, checks, chart, topHolders, activity, mainPoolName, checkedAt }` |
| `{"action":"trending"}` | `{ tokens: [...] }` (up to 8 trending Solana tokens) |
| `{"action":"wallet","address":"<owner>"}` | `{ owner, totalUsd, totalHoldings, holdings, needLook, unrealizedPnlUsd, realizedPnlUsd }` |
| `{"action":"portfolio","address":"<owner>"}` | `{ owner, holdingsSource, sol, totalUsd, change24hUsd, change24hPct, totalHoldings, unpricedTokenCount, holdings, needLook, updatedAt }` |

Errors come back as `{ "error": "<message>" }` with status 400 (bad address or unknown action), 404 (token not found), 405 (not POST), 500 or 502.

The `portfolio` action reads native SOL plus SPL and Token-2022 balances directly from Solana RPC (`SOLANA_RPC_URL` env var, defaulting to `https://api.mainnet-beta.solana.com`), retrying once on HTTP 429/5xx and falling back cleanly to CoinGecko's wallet balances endpoint if RPC is unavailable. Prices, 24h changes, images, and quick safety verdicts come from CoinGecko Pro Onchain API. `holdingsSource` reports `"solana-rpc"` or `"coingecko"` so the UI can label the balance source accurately.

## What changed from the Supabase version

- **CoinGecko key:** it comes only from the Catalyst function environment variable `COINGECKO_API_KEY`.
  The Supabase Vault fallback (`get_coingecko_key()` RPC) is gone. The key is not stored in the repo.
- **Recent-checks log:** the Supabase version wrote every `check` into the `token_checks` table, which feeds "Recently checked by others".
  That insert is dropped, so checks made through Catalyst are not logged there. The front end still reads `token_checks` from Supabase directly.
  If the feed should include Catalyst checks, write them to Catalyst Data Store and add a read action, or keep the Supabase insert.
- **Runtime:** the Deno `Deno.serve` handler became a Node `http` handler (`module.exports = async (req, res)`). The scoring and CoinGecko logic is unchanged.
- **CORS:** see below.

## CORS

Catalyst's edge answers `OPTIONS` preflight requests itself, before they reach the function.
For `http(s)` origins listed under **Console → Authentication → Authorized Domains** (with CORS enabled), the edge adds the CORS headers.
These domains are registered there now: `localhost` (covers `https://localhost` and `http://localhost`, the Capacitor Android origins) and `before-you-buy-evhefzmi.onslate.com` (the web build).

The function only adds `Access-Control-Allow-Origin` for custom-scheme origins such as `capacitor://localhost`.
Catalyst does not allow custom schemes in Authorized Domains, and a second header would duplicate the edge's header for http(s) origins, which browsers reject.

Known gap: an `OPTIONS` preflight from `Origin: capacitor://localhost` comes back 200 **without** CORS headers.
That origin is the iOS default. Capacitor 9 on Android uses `https://localhost`, which works.
If an iOS build is needed, turn on `plugins.CapacitorHttp.enabled: true` in `capacitor.config.ts` so requests go through native HTTP and skip CORS.

## Layout

```
server/catalyst/
  catalyst.json                  Catalyst project config (functions source + targets)
  src/index.ts             TypeScript source of the function
  functions/token_check/
    index.js                     compiled output that Catalyst runs
    catalyst-config.json         name token_check, stack node20, type advancedio
    package.json
```

## Deploy / redeploy

Prerequisites: the Catalyst CLI is installed and signed in (`catalyst whoami`). `.catalystrc` in this folder links it to the jebus project and is git-ignored.

```bash
cd server/catalyst

# 1. rebuild JS from TS (uses the repo's typescript)
../../node_modules/.bin/tsc src/index.ts --target ES2022 --module commonjs \
  --moduleResolution node --skipLibCheck --outDir functions/token_check
sed -i '/__esModule/d' functions/token_check/index.js

# 2. deploy only this function
catalyst deploy --only functions --non-interactive
```

Set function environment variables once. Don't put them in `catalyst-config.json` (because `catalyst pull` writes remote env vars into that file), don't commit them, and never expose them as a `VITE_` variable.

Use the Catalyst console (Serverless → Functions → token_check → Configuration → Environment Variables), or the Catalyst MCP tool `CatalystbyZoho_Update_Environment_Variable`.

Placeholders (replace with real values in the console / MCP only):

```
COINGECKO_API_KEY=CG-xxxxxxxxxxxxxxxxxxxxxxxx
SOLANA_RPC_URL=https://your-solana-rpc.example
```

`SOLANA_RPC_URL` is optional. If it is unset, `portfolio` falls back to the public Solana RPC at `https://api.mainnet-beta.solana.com`. A dedicated RPC (for example Helius) is recommended, because the public endpoint often returns 429.

Don't run `catalyst pull functions` into this folder unless you then remove `deployment.env_variables` before committing.

## Smoke test

```bash
U=https://jebus-937904618.development.catalystserverless.com/server/token_check/
curl -s -X POST "$U" -H 'content-type: application/json' \
  -d '{"action":"check","address":"DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263"}'   # BONK -> 200 + verdict
curl -s -X POST "$U" -H 'content-type: application/json' \
  -d '{"action":"portfolio","address":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"}' # portfolio -> 200 + holdings
curl -s -X POST "$U" -H 'content-type: application/json' \
  -d '{"action":"wallet","address":"9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM"}'    # wallet -> 200 + holdings
curl -si -X OPTIONS "$U" -H 'Origin: https://localhost' \
  -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type' | grep -i access-control
```

Front end (Android build): set `VITE_API_BASE=https://jebus-937904618.development.catalystserverless.com/server/token_check/` at build time.
