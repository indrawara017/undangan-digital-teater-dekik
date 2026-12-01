import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mutateAndRevalidate, revalidatePublicContent } from './revalidate-client';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn(),
    },
  },
}));

describe('revalidate-client', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockResolvedValue({ ok: true });
    vi.mocked(supabase.auth.getSession).mockResolvedValue({
      data: { session: { access_token: 'admin-jwt' } },
      error: null,
    } as never);
  });

  it('mengirim tag domain yang dinormalisasi ke POST /api/revalidate', async () => {
    await revalidatePublicContent(['events', 'sponsors']);

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/revalidate',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({
          Authorization: 'Bearer admin-jwt',
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({ tags: ['events', 'sponsors'] }),
      }),
    );
  });

  it('mutateAndRevalidate menjalankan mutasi lalu me-revalidate tag terkait saat sukses', async () => {
    const order: string[] = [];
    fetchMock.mockImplementation(async () => {
      order.push('revalidate');
      return { ok: true };
    });

    const result = await mutateAndRevalidate(async () => {
      order.push('mutate');
      return { id: 'merch-1' };
    }, 'merch');

    expect(result).toEqual({ id: 'merch-1' });
    expect(order).toEqual(['mutate', 'revalidate']);
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/revalidate',
      expect.objectContaining({
        body: JSON.stringify({ tags: ['merch'] }),
      }),
    );
  });

  it('mutateAndRevalidate tidak memanggil revalidate bila mutasi gagal', async () => {
    await expect(
      mutateAndRevalidate(async () => {
        throw new Error('DB gagal');
      }, 'members'),
    ).rejects.toThrow('DB gagal');

    expect(fetchMock).not.toHaveBeenCalled();
  });
});
