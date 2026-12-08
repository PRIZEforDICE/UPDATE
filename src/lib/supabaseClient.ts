import { createClient, SupabaseClient } from '@supabase/supabase-js';

function normalizeSupabaseUrl(raw?: string): string {
  const unquoted = (raw?.trim() || '').replace(/^['"]+|['"]+$/g, '').trim();
  if (!unquoted) return '';

  const candidate =
    !/^https?:\/\//i.test(unquoted) && /^[a-z0-9-]+\.supabase\.(co|in|net)/i.test(unquoted)
      ? `https://${unquoted}`
      : unquoted;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.origin;
    }
    return '';
  } catch {
    return '';
  }
}

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL as string | undefined);
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)
    ?.trim()
    .replace(/^['"]+|['"]+$/g, '') || '';

export const isSupabaseClientConfigured = Boolean(supabaseUrl && supabaseAnonKey);

let cachedClient: SupabaseClient | null = null;

const memoryFallbackStorage = new Map<string, string>();

const safeAuthStorage = {
  getItem(key: string): string | null {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Fallback when third-party storage is restricted in iframe
    }
    return memoryFallbackStorage.get(key) ?? null;
  },
  setItem(key: string, value: string): void {
    memoryFallbackStorage.set(key, value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Fallback when third-party storage is restricted in iframe
    }
  },
  removeItem(key: string): void {
    memoryFallbackStorage.delete(key);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Fallback when third-party storage is restricted in iframe
    }
  },
};

export function getSupabaseClient(): SupabaseClient | null {
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  if (!cachedClient) {
    try {
      cachedClient = createClient(supabaseUrl, supabaseAnonKey, {
        auth: {
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
          storage: safeAuthStorage,
        },
      });
    } catch {
      return null;
    }
  }

  return cachedClient;
}
