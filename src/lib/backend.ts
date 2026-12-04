import { supabaseAnonKey, supabaseUrl } from './supabase';

/**
 * Single place that knows where the `token-check` backend lives.
 *
 * - If VITE_API_BASE is set (e.g. the Zoho Catalyst function URL), all token-check calls go there.
 * - Otherwise they go to the Supabase Edge Function `${VITE_SUPABASE_URL}/functions/v1/token-check`.
 *
 * Both backends speak the same JSON protocol: POST { action, address? } -> JSON result or { error }.
 */
const configuredBase = (import.meta.env.VITE_API_BASE as string | undefined)?.trim();

export const usingCustomApiBase = Boolean(configuredBase);

export const tokenCheckUrl = configuredBase
  ? configuredBase.replace(/\/+$/, '')
  : `${(supabaseUrl ?? '').replace(/\/+$/, '')}/functions/v1/token-check`;

export function tokenCheckHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  // The Supabase gateway expects the public anon key. A custom backend (Catalyst) does not need it,
  // but sending it does no harm unless the backend rejects unknown auth headers, so only send it to Supabase.
  if (!usingCustomApiBase && supabaseAnonKey) headers.Authorization = `Bearer ${supabaseAnonKey}`;
  return headers;
}
