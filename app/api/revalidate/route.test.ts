import { beforeEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';
import { revalidatePath, revalidateTag } from 'next/cache';
import { resetGlobalConfigCache } from '@/lib/config';
import { resetPublicDataCaches } from '@/lib/public-data';

vi.mock('next/cache', () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(),
    },
  },
}));

vi.mock('@/lib/config', () => ({
  resetGlobalConfigCache: vi.fn(),
}));

vi.mock('@/lib/public-data', () => ({
  resetPublicDataCaches: vi.fn(),
}));

describe('POST /api/revalidate', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('ADMIN_EMAILS', '');
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-1', email: 'admin@teaterdekik.local' } },
      error: null,
    } as never);
  });

  it('menolak request tanpa otorisasi admin (401)', async () => {
    const req = new Request('http://localhost/api/revalidate', { method: 'POST' });
    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('hanya me-revalidate tag dan rute yang terdampak saat tags dikirim', async () => {
    const req = new Request('http://localhost/api/revalidate', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer admin-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tags: ['merch'] }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json).toEqual({ success: true, revalidatedTags: ['merch'] });

    expect(resetGlobalConfigCache).toHaveBeenCalledWith(['merch']);
    expect(resetPublicDataCaches).toHaveBeenCalledWith(['merch']);
    expect(revalidateTag).toHaveBeenCalledWith('merch', { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledTimes(1);
    expect(revalidatePath).toHaveBeenCalledWith('/merchandise');
    expect(revalidatePath).not.toHaveBeenCalledWith('/keturunan');
  });

  it('menolak payload dengan tag tidak dikenali (400 INVALID_TAGS)', async () => {
    const req = new Request('http://localhost/api/revalidate', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer admin-token',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ tags: ['unknown-domain'] }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.code).toBe('INVALID_TAGS');
  });
});
