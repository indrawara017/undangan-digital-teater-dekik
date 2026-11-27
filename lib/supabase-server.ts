import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';

const rateLimitStores = new Map<string, Map<string, { count: number; resetAt: number }>>();
const MAX_RATE_LIMIT_KEYS = 2000;

/**
 * In-memory sliding-window rate limiter dengan pembersihan otomatis agar memori tetap terkendali.
 */
export function checkRateLimit(
  namespace: string,
  identifier: string,
  limit = 60,
  windowMs = 60000
): boolean {
  let store = rateLimitStores.get(namespace);
  if (!store) {
    store = new Map();
    rateLimitStores.set(namespace, store);
  }

  const now = Date.now();
  if (store.size > MAX_RATE_LIMIT_KEYS) {
    for (const [key, entry] of store.entries()) {
      if (now > entry.resetAt) {
        store.delete(key);
      }
    }
  }

  const record = store.get(identifier);
  if (!record || now > record.resetAt) {
    store.set(identifier, { count: 1, resetAt: now + windowMs });
    return true;
  }

  if (record.count >= limit) {
    return false;
  }

  record.count += 1;
  return true;
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    return forwarded.split(',')[0].trim() || 'unknown';
  }
  return headers.get('x-real-ip')?.trim() || 'unknown';
}

function hasConfiguredSupabaseUrl(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return Boolean(url && !url.includes('placeholder-url.supabase.co'));
}

/**
 * Membuat Supabase client dengan Service Role Key (hanya di server, melewati RLS setelah validasi).
 * Mengembalikan null jika SUPABASE_SERVICE_ROLE_KEY tidak tersedia.
 */
export function createAdminClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceRoleKey || url.includes('placeholder-url.supabase.co')) {
    return null;
  }

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Membuat Supabase client terautentikasi per-request menggunakan JWT user.
 * Memastikan policy RLS PostgreSQL mengenali auth.role() = 'authenticated' dan auth.uid().
 */
export function createAuthenticatedClient(accessToken: string): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || !accessToken || !hasConfiguredSupabaseUrl()) {
    return null;
  }

  return createClient(url, anonKey, {
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Memilih client DB terbaik untuk eksekusi server:
 * 1. Service Role client (jika tersedia)
 * 2. Authenticated per-request client (jika ada accessToken)
 * 3. Fallback ke singleton `supabase` (termasuk saat unit testing Vitest)
 */
export function getServerDbClient(accessToken?: string): SupabaseClient {
  if (process.env.VITEST === 'true') {
    return supabase;
  }

  const adminClient = createAdminClient();
  if (adminClient) return adminClient;

  if (accessToken) {
    const authedClient = createAuthenticatedClient(accessToken);
    if (authedClient) return authedClient;
  }

  return supabase;
}

let warnedMissingAdminTable = false;

/**
 * Memverifikasi apakah user terautentikasi memang berhak bertindak sebagai admin.
 * - Jika ADMIN_EMAILS dikonfigurasi, email wajib terdaftar di allowlist.
 * - Jika Service Role aktif dan tabel `admin_users` ada, user wajib terdaftar di `admin_users`.
 */
export async function verifyAdminAccess(user: User): Promise<{ allowed: boolean; reason?: string }> {
  const adminEmailsEnv = process.env.ADMIN_EMAILS?.trim();
  if (adminEmailsEnv) {
    const allowedEmails = adminEmailsEnv
      .split(',')
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    const userEmail = (user.email || '').trim().toLowerCase();
    if (!userEmail || !allowedEmails.includes(userEmail)) {
      return { allowed: false, reason: 'Akun tidak memiliki izin admin (allowlist).' };
    }
  }

  const appRole = user.app_metadata?.role;
  if (typeof appRole === 'string' && appRole !== 'admin' && appRole !== 'service_role') {
    return { allowed: false, reason: 'Role akun bukan admin.' };
  }

  const adminClient = createAdminClient();
  if (adminClient && process.env.VITEST !== 'true') {
    const { data, error } = await adminClient
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .maybeSingle();

    if (!error) {
      if (!data) {
        return { allowed: false, reason: 'Akun belum terdaftar sebagai admin di tabel admin_users.' };
      }
    } else if (error.code === 'PGRST205' || error.code === '42P01') {
      if (!warnedMissingAdminTable) {
        warnedMissingAdminTable = true;
        console.warn(
          '[Security Notice] Tabel public.admin_users belum dibuat. Jalankan migration-security-hardening.sql untuk RBAC penuh.'
        );
      }
    }
  }

  return { allowed: true };
}
