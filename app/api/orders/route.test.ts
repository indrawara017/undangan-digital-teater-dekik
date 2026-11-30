import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}));

describe('POST /api/orders', () => {
  const EVENT_ID = '11111111-1111-1111-1111-111111111111';
  const TIER_A = '22222222-2222-2222-2222-222222222222';
  const TIER_B = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menolak request jika eventId tidak valid atau item kosong', async () => {
    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.1' },
      body: JSON.stringify({ eventId: 'bad-id', buyerName: 'Budi', buyerPhone: '081234567890', items: [] }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('menghitung total_amount di server dari harga tier DB dan membuat order + tiket', async () => {
    const orderInsertSpy = vi.fn().mockReturnValue({
      select: () => ({
        single: vi.fn().mockResolvedValue({
          data: {
            id: 'order-uuid-1',
            order_number: 'ORD-2611-ABCDEF',
            total_amount: 100000,
            expires_at: new Date(Date.now() + 86400000).toISOString(),
          },
          error: null,
        }),
      }),
    });
    const ticketInsertSpy = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: EVENT_ID, title: 'Pentas Senja' },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'ticket_tiers') {
        return {
          select: () => ({
            eq: () => ({
              in: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: TIER_A,
                    event_id: EVENT_ID,
                    name: 'Reguler',
                    price: 50000,
                    available_quota: 10,
                    max_per_order: 5,
                    is_active: true,
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'orders') {
        return { insert: orderInsertSpy };
      }
      if (table === 'tickets') {
        return { insert: ticketInsertSpy };
      }
      return {};
    }) as never);

    vi.mocked(supabase.rpc).mockResolvedValue({ data: true, error: null } as never);

    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.2' },
      body: JSON.stringify({
        eventId: EVENT_ID,
        buyerName: 'Dewi Lestari',
        buyerPhone: '6281234567890',
        buyerEmail: 'dewi@example.com',
        total_amount: 0, // tampered payload must be ignored
        items: [{ tierId: TIER_A, attendees: ['Dewi', 'Rama'] }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(orderInsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        total_amount: 100000,
        payment_status: 'pending',
      })
    );
    expect(ticketInsertSpy).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ attendee_name: 'Dewi', ticket_tier_id: TIER_A }),
        expect.objectContaining({ attendee_name: 'Rama', ticket_tier_id: TIER_A }),
      ])
    );
  });

  it('melakukan rollback kuota tier pertama jika tier kedua gagal diamankan', async () => {
    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({ data: { id: EVENT_ID, title: 'Pentas' }, error: null }),
            }),
          }),
        };
      }
      if (table === 'ticket_tiers') {
        return {
          select: () => ({
            eq: () => ({
              in: vi.fn().mockResolvedValue({
                data: [
                  { id: TIER_A, event_id: EVENT_ID, name: 'VIP', price: 100000, available_quota: 5, max_per_order: 5, is_active: true },
                  { id: TIER_B, event_id: EVENT_ID, name: 'Reguler', price: 50000, available_quota: 5, max_per_order: 5, is_active: true },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    }) as never);

    vi.mocked(supabase.rpc)
      .mockResolvedValueOnce({ data: true, error: null } as never) // tier A succeeds
      .mockResolvedValueOnce({ data: false, error: null } as never) // tier B sold out in race
      .mockResolvedValueOnce({ data: null, error: null } as never); // rollback restore_tier_quota

    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.3' },
      body: JSON.stringify({
        eventId: EVENT_ID,
        buyerName: 'Siti',
        buyerPhone: '081234567890',
        items: [
          { tierId: TIER_A, attendees: ['Siti'] },
          { tierId: TIER_B, attendees: ['Ani'] },
        ],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(409);
    expect(supabase.rpc).toHaveBeenCalledWith('restore_tier_quota', {
      p_tier_id: TIER_A,
      p_quantity: 1,
    });
  });

  it('menandai pesanan tiket gratis otomatis lunas dengan metode free_ticket', async () => {
    const orderInsertSpy = vi.fn().mockReturnValue({
      select: () => ({
        single: vi.fn().mockResolvedValue({
          data: {
            id: 'order-free-1',
            order_number: 'ORD-2611-FREE01',
            total_amount: 0,
            expires_at: new Date(Date.now() + 6 * 3600000).toISOString(),
          },
          error: null,
        }),
      }),
    });
    const ticketInsertSpy = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: EVENT_ID, title: 'Pentas Gratis' },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'ticket_tiers') {
        return {
          select: () => ({
            eq: () => ({
              in: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: TIER_A,
                    event_id: EVENT_ID,
                    name: 'Gratis Umum',
                    price: 0,
                    available_quota: 50,
                    max_per_order: 5,
                    is_active: true,
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'orders') return { insert: orderInsertSpy };
      if (table === 'tickets') return { insert: ticketInsertSpy };
      return {};
    }) as never);

    vi.mocked(supabase.rpc).mockResolvedValue({ data: true, error: null } as never);

    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.4' },
      body: JSON.stringify({
        eventId: EVENT_ID,
        buyerName: 'Bima Sakti',
        buyerPhone: '081234567890',
        paymentMethod: 'qris',
        items: [{ tierId: TIER_A, attendees: ['Bima'] }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json).toMatchObject({
      success: true,
      paymentStatus: 'paid',
      paymentMethod: 'free_ticket',
    });
    expect(orderInsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        total_amount: 0,
        payment_status: 'paid',
        payment_method: 'free_ticket',
        paid_at: expect.any(String),
      })
    );
  });

  it('menyimpan metode pembayaran yang dipilih (QRIS / E-Wallet) untuk order berbayar', async () => {
    const orderInsertSpy = vi.fn().mockReturnValue({
      select: () => ({
        single: vi.fn().mockResolvedValue({
          data: {
            id: 'order-qris-1',
            order_number: 'ORD-2611-QRIS01',
            total_amount: 50000,
            expires_at: new Date(Date.now() + 6 * 3600000).toISOString(),
          },
          error: null,
        }),
      }),
    });
    const ticketInsertSpy = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: { id: EVENT_ID, title: 'Pentas Berbayar' },
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'ticket_tiers') {
        return {
          select: () => ({
            eq: () => ({
              in: vi.fn().mockResolvedValue({
                data: [
                  {
                    id: TIER_A,
                    event_id: EVENT_ID,
                    name: 'Reguler',
                    price: 50000,
                    available_quota: 20,
                    max_per_order: 5,
                    is_active: true,
                  },
                ],
                error: null,
              }),
            }),
          }),
        };
      }
      if (table === 'orders') return { insert: orderInsertSpy };
      if (table === 'tickets') return { insert: ticketInsertSpy };
      return {};
    }) as never);

    vi.mocked(supabase.rpc).mockResolvedValue({ data: true, error: null } as never);

    const req = new Request('http://localhost/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.0.5' },
      body: JSON.stringify({
        eventId: EVENT_ID,
        buyerName: 'Rani Putri',
        buyerPhone: '081234567890',
        paymentMethod: 'qris',
        items: [{ tierId: TIER_A, attendees: ['Rani'] }],
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(201);
    const json = await res.json();
    expect(json).toMatchObject({
      success: true,
      paymentStatus: 'pending',
      paymentMethod: 'qris',
    });
    expect(orderInsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        total_amount: 50000,
        payment_status: 'pending',
        payment_method: 'qris',
        paid_at: null,
      })
    );
  });
});
