// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    storage: {
      from: vi.fn(),
    },
  },
}));

describe('POST /api/orders/[orderNumber]/proof', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menolak file non-gambar yang hanya memalsukan ekstensi/MIME', async () => {
    const formData = new FormData();
    const fakeFile = new File([new TextEncoder().encode('hello not an image payload!')], 'bukti.jpg', {
      type: 'image/jpeg',
    });
    formData.append('file', fakeFile);

    const req = new Request('http://localhost/api/orders/ORD-2611-ABCD/proof', {
      method: 'POST',
      headers: { 'x-forwarded-for': '10.0.1.1' },
      body: formData,
    });

    const res = await POST(req, { params: Promise.resolve({ orderNumber: 'ORD-2611-ABCD' }) });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.error).toMatch(/format file/i);
  });

  it('menerima file PNG valid dan memperbarui payment_proof_url untuk pesanan pending', async () => {
    const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const formData = new FormData();
    formData.append('file', new File([pngBytes], 'bukti.png', { type: 'image/png' }));

    const uploadMock = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(supabase.storage.from).mockReturnValue({ upload: uploadMock } as never);

    const updateSpy = vi.fn().mockReturnValue({
      eq: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: 'order-1', payment_proof_url: 'https://example.com/proof.png' },
              error: null,
            }),
          }),
        }),
      }),
    });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'orders') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  id: 'order-1',
                  order_number: 'ORD-2611-ABCD',
                  payment_status: 'pending',
                  expires_at: new Date(Date.now() + 3600000).toISOString(),
                },
                error: null,
              }),
            }),
          }),
          update: updateSpy,
        };
      }
      return {};
    }) as never);

    const req = new Request('http://localhost/api/orders/ORD-2611-ABCD/proof', {
      method: 'POST',
      headers: { 'x-forwarded-for': '10.0.1.2' },
      body: formData,
    });

    const res = await POST(req, { params: Promise.resolve({ orderNumber: 'ORD-2611-ABCD' }) });
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(uploadMock).toHaveBeenCalled();
    expect(updateSpy).toHaveBeenCalledWith({
      payment_proof_url: expect.stringContaining('payment-proofs/order-1/bukti-'),
    });
  });
});
