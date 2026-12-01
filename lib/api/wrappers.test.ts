import { describe, expect, it, vi, beforeEach } from 'vitest';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { apiError, withAdminAuth, withRateLimit, withValidation } from './index';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(),
    },
    from: vi.fn(),
  },
}));

describe('lib/api wrappers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('apiError mengembalikan format seragam { code, message } dengan kompatibilitas error/success', async () => {
    const res = apiError('NOT_FOUND', 'Data tidak ditemukan.', 404);
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json).toEqual({
      success: false,
      code: 'NOT_FOUND',
      message: 'Data tidak ditemukan.',
      error: 'Data tidak ditemukan.',
    });
  });

  it('withValidation menolak payload tidak valid (400) dan meneruskan payload tervalidasi', async () => {
    const schema = z.object({ name: z.string().trim().min(2, 'Nama minimal 2 karakter') });
    const handler = withValidation(schema, async (_req, data) =>
      NextResponse.json({ success: true, name: data.name }),
    );

    const badReq = new Request('http://localhost/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A' }),
    });
    const badRes = await handler(badReq);
    expect(badRes.status).toBe(400);
    const badJson = await badRes.json();
    expect(badJson.code).toBe('VALIDATION_ERROR');
    expect(badJson.message).toBe('Nama minimal 2 karakter');

    const okReq = new Request('http://localhost/test', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: '  Budi  ' }),
    });
    const okRes = await handler(okReq);
    expect(okRes.status).toBe(200);
    expect(await okRes.json()).toEqual({ success: true, name: 'Budi' });
  });

  it('withRateLimit mengembalikan 429 RATE_LIMITED saat melebihi batas', async () => {
    const handler = withRateLimit(
      {
        namespace: 'test-limit-' + Date.now(),
        maxRequests: 1,
        windowMs: 60_000,
        message: 'Batas tercapai',
      },
      async () => NextResponse.json({ success: true }),
    );

    const req1 = new Request('http://localhost/test', {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    });
    const req2 = new Request('http://localhost/test', {
      headers: { 'x-forwarded-for': '203.0.113.99' },
    });

    expect((await handler(req1)).status).toBe(200);
    const res2 = await handler(req2);
    expect(res2.status).toBe(429);
    expect((await res2.json()).code).toBe('RATE_LIMITED');
  });

  it('withAdminAuth menolak request tanpa token Bearer (401)', async () => {
    const handler = withAdminAuth(async () => NextResponse.json({ success: true }));
    const res = await handler(new Request('http://localhost/test'));
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe('UNAUTHORIZED');
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
  });
});
