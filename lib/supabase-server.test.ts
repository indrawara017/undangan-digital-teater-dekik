import { describe, it, expect, vi, afterEach } from 'vitest';
import { checkRateLimit, verifyAdminAccess } from './supabase-server';
import type { User } from '@supabase/supabase-js';

describe('supabase-server utilities', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('checkRateLimit mengizinkan permintaan sampai batas dan menolak selebihnya', () => {
    const ns = `test-ns-${Date.now()}`;
    expect(checkRateLimit(ns, 'user-a', 2, 60000)).toBe(true);
    expect(checkRateLimit(ns, 'user-a', 2, 60000)).toBe(true);
    expect(checkRateLimit(ns, 'user-a', 2, 60000)).toBe(false);
    expect(checkRateLimit(ns, 'user-b', 2, 60000)).toBe(true);
  });

  it('verifyAdminAccess menolak email di luar ADMIN_EMAILS ketika disetel', async () => {
    vi.stubEnv('ADMIN_EMAILS', 'admin1@teaterdekik.local, admin2@teaterdekik.local');
    const allowed = await verifyAdminAccess({
      id: '1',
      email: 'admin2@teaterdekik.local',
      app_metadata: {},
    } as User);
    expect(allowed.allowed).toBe(true);

    const denied = await verifyAdminAccess({
      id: '2',
      email: 'guest@example.com',
      app_metadata: {},
    } as User);
    expect(denied.allowed).toBe(false);
  });
});
