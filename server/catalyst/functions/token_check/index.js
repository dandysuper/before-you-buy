"use strict";
// CORS: the Android app (Capacitor) sends Origin capacitor://localhost (iOS) or
// https://localhost / http://localhost (Android). Web builds are served over https.
const STATIC_ALLOWED_ORIGINS = new Set([
    "capacitor://localhost",
    "ionic://localhost",
    "https://localhost",
    "http://localhost",
]);
function isAllowedOrigin(origin) {
    if (!origin)
        return false;
    if (STATIC_ALLOWED_ORIGINS.has(origin))
        return true;
    try {
        const u = new URL(origin);
        if ((u.protocol === "http:" || u.protocol === "https:" || u.protocol === "capacitor:") &&
            (u.hostname === "localhost" || u.hostname === "127.0.0.1"))
            return true;
        // Any https web origin (e.g. the hosted web build). The endpoint holds no user data.
        if (u.protocol === "https:")
            return true;
    }
    catch {
        return false;
    }
    return false;
}
function corsHeaders(origin) {
    const h = {
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin",
    };
    // Catalyst's edge answers CORS itself (preflight + response) for http(s) origins that are listed
    // under Authentication > Authorized Domains (localhost, the onslate web build). Adding our own
    // Access-Control-Allow-Origin there would duplicate the header and browsers would reject it.
    // Custom-scheme origins such as capacitor://localhost cannot be added there, so we echo those.
    if (origin && isAllowedOrigin(origin) && !/^https?:/i.test(origin)) {
        h["Access-Control-Allow-Origin"] = origin;
    }
    return h;
}
const CG_BASE = "https://pro-api.coingecko.com/api/v3/onchain";
const WSOL = "So11111111111111111111111111111111111111112";
const NATIVE_SOL = "11111111111111111111111111111111";
const SOL_IMAGE = "https://coin-images.coingecko.com/coins/images/21629/large/solana.jpg?1696520989";
const ADDRESS_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
class HttpError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}
function retryDelayMs(res, fallbackMs) {
    const header = res.headers.get("retry-after");
    if (header) {
        const secs = Number(header);
        if (Number.isFinite(secs) && secs > 0)
            return Math.min(1500, Math.max(200, Math.round(secs * 1000)));
    }
    return fallbackMs;
}
async function getApiKey() {
    // Catalyst function environment variable (set in the Catalyst console / via MCP), never in source.
    const fromEnv = process.env.COINGECKO_API_KEY;
    if (fromEnv)
        return fromEnv;
    throw new HttpError(500, "Market data is not configured yet.");
}
async function cg(key, path, allow404 = false) {
    for (let attempt = 0; attempt < 2; attempt++) {
        let res;
        try {
            res = await fetch(`${CG_BASE}${path}`, {
                headers: { "x-cg-pro-api-key": key, accept: "application/json" },
                signal: AbortSignal.timeout(8000),
            });
        }
        catch {
            if (attempt === 0) {
                await sleep(300);
                continue;
            }
            if (allow404)
                return null;
            throw new HttpError(502, "Market data is unavailable right now.");
        }
        if (res.status === 404 && allow404)
            return null;
        if ((res.status === 429 || res.status >= 500) && attempt === 0) {
            await sleep(retryDelayMs(res, 400));
            continue;
        }
        if (!res.ok) {
            if (allow404)
                return null;
            throw new HttpError(502, `Market data is unavailable right now (${res.status}).`);
        }
        return await res.json();
    }
    return null;
}
const num = (v) => {
    if (v === null || v === undefined || v === "")
        return null;
    const n = Number(v);
    return Number.isFinite(n) ? n : null;
};
const usd = (n) => n >= 1e9 ? `$${(n / 1e9).toFixed(1)}B` : n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1e3 ? `$${(n / 1e3).toFixed(0)}K` : `$${n.toFixed(0)}`;
function buildChecks(s, full) {
    const checks = [];
    const established = s.listedOnCoinGecko && (s.liquidityUsd ?? 0) > 5_000_000;
    if (s.liquidityUsd === null) {
        checks.push({
            id: "liquidity", title: "Can you sell it later?", status: "bad", penalty: 35,
            summary: "We found no trading pools for this token, so selling it could be impossible.",
            explainer: "Tokens are bought and sold from shared money pots called pools. No pool means nobody is set up to buy it from you.",
        });
    }
    else {
        const l = s.liquidityUsd;
        const status = l < 10_000 ? "bad" : l < 100_000 ? "warn" : "good";
        checks.push({
            id: "liquidity", title: "Can you sell it later?", status,
            penalty: status === "bad" ? 35 : status === "warn" ? 15 : 0,
            summary: status === "good"
                ? `There is about ${usd(l)} available for trading, so selling should be easy.`
                : status === "warn"
                    ? `Only about ${usd(l)} is available for trading. Selling a larger amount could push the price down.`
                    : `Only about ${usd(l)} is available for trading. You may struggle to sell without a big loss.`,
            explainer: "This is the money sitting in trading pools. The more there is, the easier it is to sell at a fair price.",
        });
    }
    if (s.honeypot === "yes") {
        checks.push({
            id: "honeypot", title: "Sell trap", status: "bad", penalty: 70,
            summary: "This token looks like a trap: people can buy it but are blocked from selling.",
            explainer: "A 'honeypot' lets money in but not out. Avoid it.",
        });
    }
    if (s.freezeAuthority === "yes") {
        const status = established ? "warn" : "bad";
        checks.push({
            id: "freeze", title: "Can your tokens be frozen?", status, penalty: established ? 3 : 25,
            summary: established
                ? "The issuer can freeze tokens. Large regulated tokens such as USDC keep this switch to comply with the law."
                : "The creator can freeze your tokens at any time, which would stop you from selling.",
            explainer: "A 'freeze switch' lets one wallet lock other people's tokens. It is a common tool in scams.",
        });
    }
    else if (s.freezeAuthority === "no") {
        checks.push({
            id: "freeze", title: "Can your tokens be frozen?", status: "good", penalty: 0,
            summary: "No. Nobody can freeze the tokens in your wallet.",
            explainer: "Some tokens give their creator a switch to lock holders' tokens. This one does not.",
        });
    }
    if (s.mintAuthority === "yes") {
        const status = established ? "warn" : "bad";
        checks.push({
            id: "mint", title: "Can more be created?", status, penalty: established ? 3 : 20,
            summary: established
                ? "The issuer can create more tokens. This is normal for stablecoins, which create tokens as people deposit dollars."
                : "The creator can still make unlimited new tokens, which could make yours worth less overnight.",
            explainer: "If someone can print more of a token, the value of each existing token can drop suddenly.",
        });
    }
    else if (s.mintAuthority === "no") {
        checks.push({
            id: "mint", title: "Can more be created?", status: "good", penalty: 0,
            summary: "No. The supply is fixed, so nobody can print more and dilute your share.",
            explainer: "If someone can print more of a token, the value of each existing token can drop suddenly.",
        });
    }
    if (s.top10Pct !== null) {
        const p = s.top10Pct;
        const status = p > 70 ? "bad" : p > 45 ? "warn" : "good";
        checks.push({
            id: "holders", title: "Who owns most of it?", status,
            penalty: status === "bad" ? 25 : status === "warn" ? 10 : 0,
            summary: status === "good"
                ? `The 10 biggest wallets hold ${p.toFixed(0)}%. Ownership is fairly spread out.`
                : `The 10 biggest wallets hold ${p.toFixed(0)}% of all tokens. If they sell, the price could drop fast.`,
            explainer: "When a few wallets own most of a token, they can move the price on their own. Some of these wallets may be exchanges or trading pools.",
        });
    }
    if (s.devPct !== null && s.devPct > 10) {
        checks.push({
            id: "dev", title: "Does the creator hold a lot?", status: "warn", penalty: 10,
            summary: `The creator's wallet still holds about ${s.devPct.toFixed(0)}% of the supply.`,
            explainer: "Creators holding a big share can sell it all at once, which is called a 'rug pull'.",
        });
    }
    if (full && s.buys24h !== null && s.sells24h !== null && s.buys24h + s.sells24h > 0) {
        const ratio = s.sells24h / Math.max(1, s.buys24h);
        const status = ratio > 1.6 ? "warn" : "good";
        checks.push({
            id: "activity", title: "Are people buying or selling?", status, penalty: status === "warn" ? 8 : 0,
            summary: status === "warn"
                ? `Over the last day there were ${s.sells24h.toLocaleString("en-US")} sells and only ${s.buys24h.toLocaleString("en-US")} buys. More people are getting out.`
                : `Over the last day there were ${s.buys24h.toLocaleString("en-US")} buys and ${s.sells24h.toLocaleString("en-US")} sells. Trading looks balanced.`,
            explainer: "Counts trades in the token's main pool. Many more sells than buys can mean people are losing confidence.",
        });
    }
    if (s.change24h !== null || s.change7d !== null) {
        const worst = Math.min(s.change24h ?? 0, s.change7d ?? 0);
        const best = Math.max(s.change24h ?? 0, s.change7d ?? 0);
        const status = worst < -40 || best > 300 ? "bad" : worst < -20 || best > 100 ? "warn" : "good";
        const parts = [
            s.change24h !== null ? `${s.change24h >= 0 ? "up" : "down"} ${Math.abs(s.change24h).toFixed(1)}% today` : null,
            s.change7d !== null ? `${s.change7d >= 0 ? "up" : "down"} ${Math.abs(s.change7d).toFixed(1)}% this week` : null,
        ].filter(Boolean).join(" and ");
        checks.push({
            id: "price", title: "How wild is the price?", status,
            penalty: status === "bad" ? 12 : status === "warn" ? 6 : 0,
            summary: `The price is ${parts}.${status === "good" ? " Moves look normal for crypto." : " Big swings like this mean you could lose a lot quickly."}`,
            explainer: "Very fast rises or drops often happen with hype-driven tokens and can reverse just as fast.",
        });
    }
    if (s.poolAgeDays !== null && s.poolAgeDays < 7) {
        checks.push({
            id: "age", title: "How new is it?", status: s.poolAgeDays < 2 ? "bad" : "warn",
            penalty: s.poolAgeDays < 2 ? 15 : 8,
            summary: s.poolAgeDays < 1
                ? "Trading started less than a day ago. Most brand-new tokens fail."
                : s.poolAgeDays < 2
                    ? "Trading started only about a day ago. There is little history to judge it on."
                    : `Trading started only ${Math.floor(s.poolAgeDays)} days ago. There is little history to judge it on.`,
            explainer: "New tokens have no track record, and many are launched only to be dumped on early buyers.",
        });
    }
    if (s.gtScore !== null && s.gtScore < 30) {
        checks.push({
            id: "trust", title: "Overall trust score", status: "warn", penalty: 8,
            summary: `CoinGecko's on-chain trust score is low (${s.gtScore.toFixed(0)} out of 100).`,
            explainer: "This score combines things like liquidity, trading activity, holder spread and how complete the token's info is.",
        });
    }
    return checks;
}
function verdictFrom(checks, s) {
    const score = Math.max(0, Math.min(100, 100 - checks.reduce((a, c) => a + c.penalty, 0)));
    let level = score >= 70 ? "ok" : score >= 45 ? "careful" : "risky";
    if (s.honeypot === "yes" || s.liquidityUsd === null)
        level = "risky";
    if (level === "ok" && checks.some((c) => c.status === "bad"))
        level = "careful";
    const worst = [...checks].sort((a, b) => b.penalty - a.penalty)[0];
    const reason = level === "ok" || !worst || worst.penalty === 0
        ? "No major warning signs in the data we checked. Crypto is still risky, so only buy what you can afford to lose."
        : worst.summary;
    return { level, score, reason };
}
const stripPenalty = (checks) => checks.map((c) => {
    const { penalty, ...rest } = c;
    void penalty;
    return rest;
});
async function checkToken(key, address) {
    const [tokenRes, infoRes, holdersRes] = await Promise.all([
        cg(key, `/networks/solana/tokens/${address}?include=top_pools`, true),
        cg(key, `/networks/solana/tokens/${address}/info`, true),
        cg(key, `/networks/solana/tokens/${address}/top_holders?holders=10`, true),
    ]);
    if (!tokenRes?.data?.attributes) {
        throw new HttpError(404, "We couldn't find this token on Solana. Double-check the address and try again.");
    }
    const t = tokenRes.data.attributes;
    const info = infoRes?.data?.attributes ?? {};
    const pools = (tokenRes.included ?? []).filter((p) => p.type === "pool");
    const mainPool = pools[0];
    const pa = mainPool?.attributes ?? {};
    let chart = [];
    if (mainPool) {
        const poolAddr = String(pa.address ?? mainPool.id.replace(/^solana_/, ""));
        const ohlcv = await cg(key, `/networks/solana/pools/${poolAddr}/ohlcv/day?limit=30&token=${address}`, true);
        const list = ohlcv?.data?.attributes?.ohlcv_list ?? [];
        chart = list
            .map((row) => ({ t: Number(row[0]) * 1000, price: Number(row[4]) }))
            .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.price))
            .sort((a, b) => a.t - b.t);
    }
    const priceUsd = num(t.price_usd);
    let change7d = null;
    if (chart.length >= 8 && priceUsd) {
        const weekAgo = chart[chart.length - 8].price;
        if (weekAgo > 0)
            change7d = ((priceUsd - weekAgo) / weekAgo) * 100;
    }
    const holderList = holdersRes?.data?.attributes?.holders ?? [];
    const top10FromHolders = holderList.length
        ? holderList.slice(0, 10).reduce((a, h) => a + (num(h.percentage) ?? 0), 0)
        : null;
    const top10 = num(info?.holders?.distribution_percentage?.top_10) ?? top10FromHolders;
    const createdAt = pa.pool_created_at ? Date.parse(pa.pool_created_at) : NaN;
    const signals = {
        liquidityUsd: pools.length ? num(t.total_reserve_in_usd) : null,
        marketCapUsd: num(t.market_cap_usd) ?? num(t.fdv_usd),
        listedOnCoinGecko: Boolean(t.coingecko_coin_id),
        mintAuthority: info.mint_authority ?? null,
        freezeAuthority: info.freeze_authority ?? null,
        honeypot: info.is_honeypot ?? null,
        top10Pct: top10,
        devPct: num(info.developer_holding_percentage),
        gtScore: num(info.gt_score),
        buys24h: num(pa.transactions?.h24?.buys),
        sells24h: num(pa.transactions?.h24?.sells),
        change24h: num(pa.price_change_percentage?.h24),
        change7d,
        poolAgeDays: Number.isFinite(createdAt) ? (Date.now() - createdAt) / 86_400_000 : null,
    };
    const checks = buildChecks(signals, true);
    const verdict = verdictFrom(checks, signals);
    const token = {
        address,
        name: String(t.name ?? ""),
        symbol: String(t.symbol ?? ""),
        image: typeof t.image_url === "string" && t.image_url.startsWith("https://") ? t.image_url : null,
        priceUsd,
        change24h: signals.change24h,
        change7d,
        marketCapUsd: signals.marketCapUsd,
        liquidityUsd: signals.liquidityUsd,
        volume24hUsd: num(t.volume_usd?.h24),
        holderCount: num(info?.holders?.count),
        website: Array.isArray(info.websites) && typeof info.websites[0] === "string" ? info.websites[0] : null,
        twitter: typeof info.twitter_handle === "string" ? info.twitter_handle : null,
        coingeckoId: t.coingecko_coin_id ?? null,
    };
    return {
        token,
        verdict,
        checks: stripPenalty(checks),
        chart,
        topHolders: holderList.slice(0, 10).map((h) => ({
            rank: num(h.rank),
            percentage: num(h.percentage),
            label: typeof h.label === "string" ? h.label : null,
            address: String(h.address ?? ""),
        })),
        activity: {
            buys: signals.buys24h,
            sells: signals.sells24h,
            buyers: num(pa.transactions?.h24?.buyers),
            sellers: num(pa.transactions?.h24?.sellers),
        },
        mainPoolName: typeof pa.name === "string" ? pa.name : null,
        checkedAt: new Date().toISOString(),
    };
}
async function trending(key) {
    const res = await cg(key, `/networks/solana/trending_pools?include=base_token&page=1&duration=24h`);
    const included = res?.included ?? [];
    const seen = new Set();
    const out = [];
    for (const tok of included) {
        const a = tok?.attributes;
        if (!a?.address || seen.has(a.address) || a.address === WSOL)
            continue;
        seen.add(a.address);
        out.push({
            address: a.address,
            name: String(a.name ?? ""),
            symbol: String(a.symbol ?? ""),
            image: typeof a.image_url === "string" && a.image_url.startsWith("https://") ? a.image_url : null,
        });
        if (out.length >= 8)
            break;
    }
    return { tokens: out };
}
async function walletScan(key, owner) {
    const [balRes, pnlRes] = await Promise.all([
        cg(key, `/wallets/${owner}/balances?networks=solana`),
        cg(key, `/wallets/${owner}/pnl?networks=solana`, true),
    ]);
    const balances = balRes?.data?.attributes?.balances ?? [];
    const valued = balances
        .filter((b) => b?.network === "solana" && typeof b.address === "string")
        .map((b) => {
        const isSol = b.address === NATIVE_SOL || b.address === WSOL;
        return {
            address: String(b.address),
            name: b.address === NATIVE_SOL ? "Solana" : String(b.name ?? ""),
            symbol: String(b.symbol ?? ""),
            image: null,
            isSol,
            amount: num(b.balance) ?? 0,
            priceUsd: num(b.price_usd),
            valueUsd: num(b.value_usd),
            change24h: num(b.h24_price_change_percentage),
            liquidityUsd: num(b.total_reserve_in_usd),
            listed: Boolean(b.coingecko_coin_id),
        };
    })
        .filter((h) => (h.valueUsd ?? 0) >= 0.01)
        .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
    const holdings = valued.slice(0, 15);
    const tokenMints = holdings.filter((h) => !h.isSol).map((h) => h.address);
    const images = new Map();
    if (tokenMints.length) {
        const multi = await cg(key, `/networks/solana/tokens/multi/${tokenMints.join(",")}`, true);
        for (const d of multi?.data ?? []) {
            const a = d?.attributes;
            if (typeof a?.image_url === "string" && a.image_url.startsWith("https://"))
                images.set(a.address, a.image_url);
        }
    }
    const scored = await Promise.all(holdings.map(async (h) => {
        const image = images.get(h.address) ?? (h.isSol ? SOL_IMAGE : null);
        if (h.isSol) {
            return { ...h, image, verdict: { level: "ok", score: 100, reason: "SOL is Solana's own coin, used to pay network fees." } };
        }
        const info = (await cg(key, `/networks/solana/tokens/${h.address}/info`, true))?.data?.attributes ?? {};
        const s = {
            liquidityUsd: h.liquidityUsd, marketCapUsd: null, listedOnCoinGecko: h.listed,
            mintAuthority: info.mint_authority ?? null, freezeAuthority: info.freeze_authority ?? null,
            honeypot: info.is_honeypot ?? null,
            top10Pct: num(info?.holders?.distribution_percentage?.top_10),
            devPct: num(info.developer_holding_percentage), gtScore: num(info.gt_score),
            buys24h: null, sells24h: null, change24h: h.change24h, change7d: null, poolAgeDays: null,
        };
        return { ...h, image, verdict: verdictFrom(buildChecks(s, false), s) };
    }));
    const pnl = pnlRes?.data?.attributes;
    return {
        owner,
        totalUsd: num(balRes?.data?.attributes?.total_value_usd) ?? scored.reduce((a, h) => a + (h.valueUsd ?? 0), 0),
        totalHoldings: valued.length,
        holdings: scored.map((h) => publicHolding(h)),
        needLook: scored.filter((h) => h.verdict.level !== "ok").length,
        unrealizedPnlUsd: num(pnl?.total_unrealized_pnl_usd),
        realizedPnlUsd: num(pnl?.total_realized_pnl_usd),
    };
}
// ---------------------------------------------------------------------------
// Wallet tracker: holdings read straight from Solana RPC, priced by CoinGecko.
// ---------------------------------------------------------------------------
const TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
const TOKEN_2022_PROGRAM = "TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb";
const DEFAULT_RPC = "https://api.mainnet-beta.solana.com";
const MAX_SCORED = 15;
function publicHolding(h) {
    const { isSol, listed, ...rest } = h;
    void isSol;
    void listed;
    return rest;
}
function cgBalanceAmount(b) {
    const direct = num(b?.balance);
    if (direct !== null)
        return direct;
    const raw = num(b?.balance_raw);
    const dec = num(b?.decimals);
    if (raw !== null && dec !== null && dec >= 0 && dec <= 18)
        return raw / 10 ** dec;
    return 0;
}
async function solanaRpc(method, params) {
    const url = process.env.SOLANA_RPC_URL?.trim() || DEFAULT_RPC;
    const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
    for (let attempt = 0; attempt < 2; attempt++) {
        let res;
        try {
            res = await fetch(url, {
                method: "POST",
                headers: { "content-type": "application/json" },
                body,
                signal: AbortSignal.timeout(6000),
            });
        }
        catch (e) {
            if (attempt === 0) {
                await sleep(450 + Math.floor(Math.random() * 150));
                continue;
            }
            throw new Error(`Solana RPC ${method} failed: ${e.message}`);
        }
        if ((res.status === 429 || res.status >= 500) && attempt === 0) {
            await sleep(retryDelayMs(res, 500 + Math.floor(Math.random() * 150)));
            continue;
        }
        if (!res.ok)
            throw new Error(`Solana RPC ${method} failed (${res.status})`);
        const data = await res.json().catch(() => null);
        if (data?.error) {
            const errMsg = String(data.error.message ?? "unknown");
            const retryable = data.error.code === 429 || /too many requests|rate limit/i.test(errMsg);
            if (retryable && attempt === 0) {
                await sleep(500 + Math.floor(Math.random() * 150));
                continue;
            }
            throw new Error(`Solana RPC ${method} error: ${errMsg}`);
        }
        if (!data || !("result" in data))
            throw new Error(`Solana RPC ${method} returned invalid JSON`);
        return data.result;
    }
    throw new Error(`Solana RPC ${method} failed after retry`);
}
/** SOL balance (in SOL) and SPL / Token-2022 balances grouped by mint, read from Solana RPC. */
async function readOnchainBalances(owner) {
    const [lamports, spl, t22] = await Promise.all([
        solanaRpc("getBalance", [owner, { commitment: "confirmed" }]),
        solanaRpc("getTokenAccountsByOwner", [owner, { programId: TOKEN_PROGRAM }, { encoding: "jsonParsed", commitment: "confirmed" }]),
        solanaRpc("getTokenAccountsByOwner", [owner, { programId: TOKEN_2022_PROGRAM }, { encoding: "jsonParsed", commitment: "confirmed" }]),
    ]);
    const sol = (num(lamports?.value) ?? 0) / 1e9;
    const tokens = new Map();
    for (const acc of [...(spl?.value ?? []), ...(t22?.value ?? [])]) {
        const info = acc?.account?.data?.parsed?.info;
        const mint = info?.mint;
        const amount = num(info?.tokenAmount?.uiAmountString ?? info?.tokenAmount?.uiAmount) ?? 0;
        if (typeof mint !== "string" || amount <= 0)
            continue;
        tokens.set(mint, (tokens.get(mint) ?? 0) + amount);
    }
    // Wrapped SOL sitting in a token account is still SOL for the user.
    const wrapped = tokens.get(WSOL) ?? 0;
    tokens.delete(WSOL);
    return { sol: sol + wrapped, nativeSol: sol, wrappedSol: wrapped, tokens };
}
async function portfolio(key, owner) {
    const [onchain, cgBalRes] = await Promise.all([
        readOnchainBalances(owner).then((r) => ({ ok: true, ...r })).catch((e) => {
            console.error("solana rpc failed", e.message);
            return { ok: false, sol: 0, nativeSol: 0, wrappedSol: 0, tokens: new Map() };
        }),
        cg(key, `/wallets/${owner}/balances?networks=solana`, true),
    ]);
    if (!onchain.ok && !cgBalRes) {
        throw new HttpError(502, "Could not read wallet balances right now. Please try again.");
    }
    // CoinGecko wallet balances give names, prices, 24h change and liquidity for the wallet's priced tokens.
    const cgByMint = new Map();
    let cgNativeSol = null;
    let cgWrappedSol = null;
    for (const b of cgBalRes?.data?.attributes?.balances ?? []) {
        if (b?.network !== "solana" || typeof b.address !== "string")
            continue;
        if (b.address === NATIVE_SOL)
            cgNativeSol = b;
        else if (b.address === WSOL)
            cgWrappedSol = b;
        else
            cgByMint.set(b.address, b);
    }
    const cgSolMeta = cgNativeSol ?? cgWrappedSol;
    const cgNativeAmount = cgNativeSol ? cgBalanceAmount(cgNativeSol) : 0;
    const cgWrappedAmount = cgWrappedSol ? cgBalanceAmount(cgWrappedSol) : 0;
    const holdings = [];
    const solAmount = onchain.ok ? onchain.sol : cgNativeAmount + cgWrappedAmount;
    holdings.push({
        address: WSOL,
        name: "Solana",
        symbol: "SOL",
        image: SOL_IMAGE,
        isSol: true,
        amount: solAmount,
        priceUsd: num(cgSolMeta?.price_usd) ?? num(cgWrappedSol?.price_usd),
        valueUsd: null,
        change24h: num(cgSolMeta?.h24_price_change_percentage) ?? num(cgWrappedSol?.h24_price_change_percentage),
        liquidityUsd: num(cgSolMeta?.total_reserve_in_usd) ?? num(cgWrappedSol?.total_reserve_in_usd),
        listed: true,
        verdict: { level: "ok", score: 100, reason: "SOL is Solana's own coin, used to pay network fees." },
    });
    const rpcMints = onchain.ok ? [...onchain.tokens.keys()] : [...cgByMint.keys()];
    for (const mint of rpcMints) {
        const b = cgByMint.get(mint);
        const amount = onchain.ok ? (onchain.tokens.get(mint) ?? 0) : cgBalanceAmount(b);
        if (amount <= 0)
            continue;
        holdings.push({
            address: mint,
            name: String(b?.name ?? ""),
            symbol: String(b?.symbol ?? ""),
            image: null,
            isSol: false,
            amount,
            priceUsd: num(b?.price_usd),
            valueUsd: null,
            change24h: num(b?.h24_price_change_percentage),
            liquidityUsd: num(b?.total_reserve_in_usd),
            listed: Boolean(b?.coingecko_coin_id),
            verdict: null,
        });
    }
    // Tokens CoinGecko's wallet endpoint did not cover: ask the token endpoints in parallel batches of 30.
    const missing = holdings.filter((h) => !h.isSol && h.priceUsd === null).map((h) => h.address).slice(0, 90);
    const meta = new Map();
    const missingBatches = [];
    for (let i = 0; i < missing.length; i += 30) {
        missingBatches.push(missing.slice(i, i + 30));
    }
    if (missingBatches.length) {
        const results = await Promise.all(missingBatches.map((batch) => cg(key, `/networks/solana/tokens/multi/${batch.join(",")}`, true)));
        for (const multi of results) {
            for (const d of multi?.data ?? []) {
                if (typeof d?.attributes?.address === "string")
                    meta.set(d.attributes.address, d.attributes);
            }
        }
    }
    // Fill metadata & prices from tokens/multi before deciding which tokens still need 24h change.
    for (const h of holdings) {
        const m = meta.get(h.address);
        if (m) {
            if (!h.name)
                h.name = String(m.name ?? "");
            if (!h.symbol)
                h.symbol = String(m.symbol ?? "");
            h.priceUsd = h.priceUsd ?? num(m.price_usd);
            h.liquidityUsd = h.liquidityUsd ?? num(m.total_reserve_in_usd);
            h.listed = h.listed || Boolean(m.coingecko_coin_id);
            if (typeof m.image_url === "string" && m.image_url.startsWith("https://"))
                h.image = m.image_url;
        }
    }
    // 24h change (and SOL price if missing) for SOL and priced tokens lacking 24h change.
    const solHolding = holdings[0];
    const needChangeSet = new Set();
    if (solHolding.priceUsd === null || solHolding.change24h === null)
        needChangeSet.add(WSOL);
    for (const h of holdings) {
        if (needChangeSet.size >= 30)
            break;
        if (!h.isSol && h.priceUsd !== null && h.change24h === null)
            needChangeSet.add(h.address);
    }
    const needChange = [...needChangeSet];
    let priceAttrs = {};
    if (needChange.length) {
        const priceRes = await cg(key, `/simple/networks/solana/token_price/${needChange.join(",")}?include_24hr_price_change=true`, true);
        priceAttrs = priceRes?.data?.attributes ?? {};
    }
    for (const h of holdings) {
        if (h.isSol) {
            h.priceUsd = h.priceUsd ?? num(priceAttrs.token_prices?.[WSOL]);
            h.change24h = h.change24h ?? num(priceAttrs.h24_price_change_percentage?.[WSOL]);
        }
        else if (h.change24h === null) {
            h.change24h = num(priceAttrs.h24_price_change_percentage?.[h.address]);
        }
        h.valueUsd = h.priceUsd !== null ? h.amount * h.priceUsd : null;
    }
    // Images (and any missing liquidity/listing info) for priced SPL tokens not already fetched in meta.
    const imgMints = holdings
        .filter((h) => !h.isSol && !h.image && (h.valueUsd ?? 0) >= 0.01 && !meta.has(h.address))
        .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0))
        .slice(0, 30)
        .map((h) => h.address);
    if (imgMints.length) {
        const multi = await cg(key, `/networks/solana/tokens/multi/${imgMints.join(",")}`, true);
        for (const d of multi?.data ?? []) {
            const a = d?.attributes;
            if (typeof a?.address === "string")
                meta.set(a.address, a);
        }
        for (const h of holdings) {
            const a = meta.get(h.address);
            if (!a)
                continue;
            if (!h.image && typeof a.image_url === "string" && a.image_url.startsWith("https://"))
                h.image = a.image_url;
            h.liquidityUsd = h.liquidityUsd ?? num(a.total_reserve_in_usd);
            h.listed = h.listed || Boolean(a.coingecko_coin_id);
            if (!h.name)
                h.name = String(a.name ?? "");
            if (!h.symbol)
                h.symbol = String(a.symbol ?? "");
        }
    }
    const priced = holdings
        .filter((h) => (h.isSol ? h.amount > 0 : (h.valueUsd ?? 0) >= 0.01))
        .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
    const unpricedCount = holdings.filter((h) => !h.isSol && h.priceUsd === null).length;
    const shown = priced.slice(0, 25);
    // Safety verdict per token, using the same scoring as the token check (quick version).
    await Promise.all(shown.slice(0, MAX_SCORED).map(async (h) => {
        if (h.isSol)
            return;
        const info = (await cg(key, `/networks/solana/tokens/${h.address}/info`, true))?.data?.attributes ?? {};
        const s = {
            liquidityUsd: h.liquidityUsd, marketCapUsd: null, listedOnCoinGecko: h.listed,
            mintAuthority: info.mint_authority ?? null, freezeAuthority: info.freeze_authority ?? null,
            honeypot: info.is_honeypot ?? null,
            top10Pct: num(info?.holders?.distribution_percentage?.top_10),
            devPct: num(info.developer_holding_percentage), gtScore: num(info.gt_score),
            buys24h: null, sells24h: null, change24h: h.change24h, change7d: null, poolAgeDays: null,
        };
        h.verdict = verdictFrom(buildChecks(s, false), s);
    }));
    const totalUsd = priced.reduce((a, h) => a + (h.valueUsd ?? 0), 0);
    let changeUsd = 0;
    let base = 0;
    for (const h of priced) {
        if (h.valueUsd === null || h.change24h === null || h.change24h <= -99.99)
            continue;
        const prev = h.valueUsd / (1 + h.change24h / 100);
        if (!Number.isFinite(prev) || prev <= 0)
            continue;
        changeUsd += h.valueUsd - prev;
        base += prev;
    }
    const sol = holdings[0];
    return {
        owner,
        holdingsSource: onchain.ok ? "solana-rpc" : "coingecko",
        sol: {
            amount: sol.amount,
            nativeAmount: onchain.ok ? onchain.nativeSol : (cgNativeSol ? cgNativeAmount : null),
            wrappedAmount: onchain.ok ? onchain.wrappedSol : (cgWrappedSol ? cgWrappedAmount : null),
            priceUsd: sol.priceUsd,
            valueUsd: sol.priceUsd !== null ? sol.amount * sol.priceUsd : null,
            change24h: sol.change24h,
        },
        totalUsd,
        change24hUsd: base > 0 ? changeUsd : null,
        change24hPct: base > 0 ? (changeUsd / base) * 100 : null,
        totalHoldings: priced.length,
        unpricedTokenCount: unpricedCount,
        holdings: shown.map((h) => publicHolding(h)),
        needLook: shown.filter((h) => h.verdict !== null && h.verdict.level !== "ok").length,
        updatedAt: new Date().toISOString(),
    };
}
// ---------------------------------------------------------------------------
// Catalyst Advanced I/O entry point (Node.js http). Same JSON contract as the
// Supabase Edge Function: POST { action, address? } -> JSON result or { error }.
// ---------------------------------------------------------------------------
function readBody(req) {
    return new Promise((resolve, reject) => {
        const chunks = [];
        let size = 0;
        req.on("data", (c) => {
            size += c.length;
            if (size > 64 * 1024) {
                reject(new HttpError(413, "Request is too large."));
                req.destroy();
                return;
            }
            chunks.push(c);
        });
        req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
        req.on("error", reject);
    });
}
async function handleRequest(method, rawBody) {
    try {
        if (method !== "POST")
            throw new HttpError(405, "Method not allowed");
        let body = {};
        try {
            body = rawBody ? JSON.parse(rawBody) : {};
        }
        catch {
            body = {};
        }
        const action = body?.action;
        const key = await getApiKey();
        if (action === "trending")
            return { status: 200, body: await trending(key) };
        const address = typeof body?.address === "string" ? body.address.trim() : "";
        if (!ADDRESS_RE.test(address)) {
            throw new HttpError(400, "That doesn't look like a Solana address. It should be 32 to 44 letters and numbers.");
        }
        if (action === "check")
            return { status: 200, body: await checkToken(key, address) };
        if (action === "wallet")
            return { status: 200, body: await walletScan(key, address) };
        if (action === "portfolio")
            return { status: 200, body: await portfolio(key, address) };
        throw new HttpError(400, "Unknown action");
    }
    catch (err) {
        const status = err instanceof HttpError ? err.status : 500;
        const message = err instanceof HttpError ? err.message : "Something went wrong. Please try again.";
        if (!(err instanceof HttpError))
            console.error(err);
        return { status, body: { error: message } };
    }
}
module.exports = async (req, res) => {
    const origin = typeof req.headers.origin === "string" ? req.headers.origin : undefined;
    const cors = corsHeaders(origin);
    if (req.method === "OPTIONS") {
        res.writeHead(200, cors);
        res.end();
        return;
    }
    let result;
    try {
        const raw = await readBody(req);
        result = await handleRequest(req.method ?? "GET", raw);
    }
    catch (err) {
        const status = err instanceof HttpError ? err.status : 500;
        result = { status, body: { error: err instanceof HttpError ? err.message : "Something went wrong. Please try again." } };
    }
    res.writeHead(result.status, { ...cors, "Content-Type": "application/json" });
    res.end(JSON.stringify(result.body));
};
