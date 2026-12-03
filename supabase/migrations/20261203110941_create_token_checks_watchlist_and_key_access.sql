/*
# Token check history, device watchlists, and private API key access

## Plain-English summary
Adds storage for the "Before You Buy" token safety checker:
- every token check result is recorded so the home page can show "Recently checked by others";
- each browser/device can keep a private watchlist of starred tokens;
- the server function can read the CoinGecko API key from the encrypted vault without it ever being in code.

## 1. New tables
- `token_checks` (public feed of recent checks; written only by the server function)
  - `id` uuid primary key
  - `token_address` text: Solana token mint address
  - `name`, `symbol`, `image_url` text: display info from CoinGecko
  - `verdict` text: one of ok / careful / risky
  - `score` integer 0-100
  - `reason` text: one-sentence plain-language reason
  - `created_at` timestamptz
- `watchlist_items` (private per-device starred tokens; only reachable through functions below)
  - `id` uuid primary key
  - `device_id` uuid: random secret id generated in the user's browser
  - `token_address`, `name`, `symbol`, `image_url` text
  - `created_at` timestamptz
  - unique (device_id, token_address)

## 2. New functions
- `watchlist_list(p_device uuid)`, `watchlist_add(...)`, `watchlist_remove(...)`: SECURITY DEFINER,
  only touch rows for the given device id (the device id acts as a private key held by the browser).
- `get_coingecko_key()`: SECURITY DEFINER, reads the vault secret `coingecko_api_key`.
  EXECUTE granted only to `service_role` (the server function), never to anon/authenticated.

## 3. Security
- RLS enabled on both tables.
- `token_checks`: anon + authenticated may SELECT (intentionally public feed). Insert/update/delete only by
  service_role (no client policies for those verbs, and no client grants).
- `watchlist_items`: no client grants or policies at all; access only via the watchlist functions.

## Important notes
1. The API key value itself is NOT stored by this migration; it is added to the vault separately.
2. All statements are idempotent and safe to re-run.
*/

CREATE TABLE IF NOT EXISTS token_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  token_address text NOT NULL,
  name text NOT NULL DEFAULT '',
  symbol text NOT NULL DEFAULT '',
  image_url text,
  verdict text NOT NULL CHECK (verdict IN ('ok','careful','risky')),
  score integer NOT NULL CHECK (score BETWEEN 0 AND 100),
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS token_checks_created_at_idx ON token_checks (created_at DESC);
CREATE INDEX IF NOT EXISTS token_checks_token_idx ON token_checks (token_address);

ALTER TABLE token_checks ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON token_checks TO anon, authenticated;
GRANT SELECT, INSERT ON token_checks TO service_role;

DROP POLICY IF EXISTS "Public can read recent checks" ON token_checks;
CREATE POLICY "Public can read recent checks" ON token_checks FOR SELECT
TO anon, authenticated USING (true);

CREATE TABLE IF NOT EXISTS watchlist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  device_id uuid NOT NULL,
  token_address text NOT NULL,
  name text NOT NULL DEFAULT '',
  symbol text NOT NULL DEFAULT '',
  image_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (device_id, token_address)
);

CREATE INDEX IF NOT EXISTS watchlist_items_device_idx ON watchlist_items (device_id, created_at DESC);

ALTER TABLE watchlist_items ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION watchlist_list(p_device uuid)
RETURNS TABLE (token_address text, name text, symbol text, image_url text, created_at timestamptz)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT w.token_address, w.name, w.symbol, w.image_url, w.created_at
  FROM watchlist_items w
  WHERE w.device_id = p_device
  ORDER BY w.created_at DESC
  LIMIT 100;
$$;

CREATE OR REPLACE FUNCTION watchlist_add(p_device uuid, p_token text, p_name text, p_symbol text, p_image text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_token !~ '^[1-9A-HJ-NP-Za-km-z]{32,44}$' THEN
    RAISE EXCEPTION 'invalid token address';
  END IF;
  IF (SELECT count(*) FROM watchlist_items WHERE device_id = p_device) >= 100 THEN
    RAISE EXCEPTION 'watchlist full';
  END IF;
  INSERT INTO watchlist_items (device_id, token_address, name, symbol, image_url)
  VALUES (p_device, p_token, left(coalesce(p_name, ''), 120), left(coalesce(p_symbol, ''), 40),
          CASE WHEN p_image ~ '^https://' THEN left(p_image, 500) ELSE NULL END)
  ON CONFLICT (device_id, token_address) DO NOTHING;
END;
$$;

CREATE OR REPLACE FUNCTION watchlist_remove(p_device uuid, p_token text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM watchlist_items WHERE device_id = p_device AND token_address = p_token;
$$;

GRANT EXECUTE ON FUNCTION watchlist_list(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION watchlist_add(uuid, text, text, text, text) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION watchlist_remove(uuid, text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION get_coingecko_key()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT decrypted_secret FROM vault.decrypted_secrets WHERE name = 'coingecko_api_key' LIMIT 1;
$$;

REVOKE EXECUTE ON FUNCTION get_coingecko_key() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION get_coingecko_key() TO service_role;
