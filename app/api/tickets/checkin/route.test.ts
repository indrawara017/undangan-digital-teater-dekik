import { describe, expect, it, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';
import { signTicketPayload } from '@/lib/ticket-crypto';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: { getUser: vi.fn() },
    from: vi.fn(),
  },
}));

vi.mock('@/lib/supabase-server', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/supabase-server')>();
  return {
    ...actual,
    verifyAdminAccess: vi.fn().mockResolvedValue({ allowed: true }),
    getServerDbClient: () => supabase,
  };
});

describe('POST /api/tickets/checkin', () => {
  const SECRET = 'test-qr-secret-32-chars-minimum-12345';
  const EVENT_A = '11111111-1111-1111-1111-111111111111';
  const EVENT_B = '22222222-2222-2222-2222-222222222222';
  const TICKET_ID = '33333333-3333-3333-3333-333333333333';

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.QR_SECRET = SECRET;
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-1', email: 'admin@teaterdekik.local' } },
      error: null,
    } as never);
  });

  it('menolak request tanpa Authorization Bearer (401 UNAUTHORIZED)', async () => {
    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scannedCode: 'abc' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(401);
    expect((await res.json()).code).toBe('UNAUTHORIZED');
  });

  it('menolak token bertanda tangan palsu dengan INVALID_SIGNATURE tanpa query DB', async () => {
    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token',
      },
      body: JSON.stringify({ scannedCode: 'eyJ2IjoxfQ.badsignature' }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).status).toBe('INVALID_SIGNATURE');
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('menolak tiket dari pementasan berbeda dengan EVENT_MISMATCH dan mencatat scan_logs', async () => {
    const scanInsertSpy = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'scan_logs') return { insert: scanInsertSpy };
      return {};
    }) as never);

    const token = signTicketPayload(
      { v: 1, t: 'pub', id: TICKET_ID, c: 'TIK-1234', e: EVENT_A },
      SECRET,
    );

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token',
      },
      body: JSON.stringify({ scannedCode: token, selectedEventId: EVENT_B }),
    });
    const res = await POST(req);
    expect(res.status).toBe(400);
    expect((await res.json()).status).toBe('EVENT_MISMATCH');
    expect(scanInsertSpy).toHaveBeenCalledWith(
      expect.objectContaining({ scan_status: 'event_mismatch' }),
    );
  });

  it('memproses check-in tiket publik lunas dan menolak scan ganda', async () => {
    const scanInsertSpy = vi.fn().mockResolvedValue({ error: null });
    let checkedIn = false;

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'scan_logs') return { insert: scanInsertSpy };
      if (table === 'tickets') {
        return {
          update: () => ({
            eq: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: vi.fn().mockImplementation(async () => {
                    if (checkedIn) return { data: null, error: null };
                    checkedIn = true;
                    return {
                      data: {
                        id: TICKET_ID,
                        attendee_name: 'Rama',
                        ticket_code: 'TIK-1234',
                        is_checked_in: true,
                        ticket_tiers: { name: 'VIP' },
                        orders: { id: 'o1', payment_status: 'paid', event_id: EVENT_A },
                      },
                      error: null,
                    };
                  }),
                }),
              }),
            }),
          }),
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  id: TICKET_ID,
                  attendee_name: 'Rama',
                  is_checked_in: true,
                  checked_in_at: new Date().toISOString(),
                  ticket_tiers: { name: 'VIP' },
                },
                error: null,
              }),
            }),
          }),
        };
      }
      return {};
    }) as never);

    const token = signTicketPayload(
      { v: 1, t: 'pub', id: TICKET_ID, c: 'TIK-1234', e: EVENT_A },
      SECRET,
    );

    const req1 = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token',
      },
      body: JSON.stringify({ scannedCode: token, selectedEventId: EVENT_A }),
    });
    const res1 = await POST(req1);
    expect(res1.status).toBe(200);
    expect((await res1.json()).status).toBe('SUCCESS');

    const req2 = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer valid-token',
      },
      body: JSON.stringify({ scannedCode: token, selectedEventId: EVENT_A }),
    });
    const res2 = await POST(req2);
    expect((await res2.json()).status).toBe('ALREADY_CHECKED_IN');
  });
});
