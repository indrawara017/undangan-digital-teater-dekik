import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    storage: { from: vi.fn() },
  },
}));

describe('POST /api/orders/[orderNumber]/proof', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menolak nomor pesanan tidak valid dengan format error { code, message }', async () => {
    const req = new Request('http://localhost/api/orders/x/proof', {
      method: 'POST',
      headers: { 'x-forwarded-for': '10.1.0.1' },
    });
    const res = await POST(req, { params: Promise.resolve({ orderNumber: '!!' }) });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.code).toBe('INVALID_ORDER_NUMBER');
    expect(json.message).toContain('Nomor pesanan');
  });

  it('menolak file dengan magic bytes bukan gambar valid (400 INVALID_FILE_TYPE)', async () => {
    const fd = new FormData();
    fd.append('file', new File(['not-an-image-at-all'], 'fake.jpg', { type: 'image/jpeg' }));
    const req = new Request('http://localhost/api/orders/ORD-2612-AAA111/proof', {
      method: 'POST',
      headers: { 'x-forwarded-for': '10.1.0.2' },
      body: fd,
    });
    const res = await POST(req, {
      params: Promise.resolve({ orderNumber: 'ORD-2612-AAA111' }),
    });
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.code).toBe('INVALID_FILE_TYPE');
  });
});
