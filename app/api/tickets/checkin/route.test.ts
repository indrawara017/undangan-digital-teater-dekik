import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { POST } from './route';
import { signTicketPayload } from '@/lib/ticket-crypto';
import { supabase } from '@/lib/supabase';

// Mock Supabase
vi.mock('@/lib/supabase', () => {
  return {
    supabase: {
      auth: {
        getUser: vi.fn(),
      },
      from: vi.fn(),
    },
  };
});

// Mock config
vi.mock('@/lib/config', () => {
  return {
    getGlobalConfig: vi.fn().mockResolvedValue({
      allowLegacyTickets: true,
    }),
  };
});

describe('POST /api/tickets/checkin', () => {
  const SECRET = 'test-checkin-secret-12345';

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('QR_SECRET', SECRET);
    vi.stubEnv('ADMIN_EMAILS', '');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('mengembalikan 401 Unauthorized jika tidak ada header Authorization', async () => {
    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scannedCode: 'some-code' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.error).toMatch(/unauthorized/i);
  });

  it('mengembalikan 401 Unauthorized jika sesi admin tidak valid', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: null },
      error: new Error('No session') as never,
    } as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer bad-token',
      },
      body: JSON.stringify({ scannedCode: 'some-code' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it('mengembalikan 403 Forbidden jika akun terautentikasi tidak termasuk allowlist ADMIN_EMAILS', async () => {
    vi.stubEnv('ADMIN_EMAILS', 'owner@teaterdekik.local');
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'user-1', email: 'intruder@example.com' } },
      error: null,
    } as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer user-token',
      },
      body: JSON.stringify({ scannedCode: 'some-code' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(403);
    const json = await res.json();
    expect(json.error).toMatch(/forbidden/i);
  });

  it('mengembalikan 400 INVALID_SIGNATURE seketika dan 0 query ke database jika token cacat/palsu', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123', email: 'admin@teaterdekik.local' } },
      error: null,
    } as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: 'invalidpayload.invalidsignature' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.status).toBe('INVALID_SIGNATURE');
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('mengembalikan 400 EVENT_MISMATCH jika tiket sah tetapi untuk pementasan yang berbeda', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const insertMock = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(supabase.from).mockReturnValue({
      insert: insertMock,
    } as never);

    const validToken = signTicketPayload(
      {
        v: 1,
        t: 'pub',
        id: 'ticket-uuid-1',
        c: 'TIK-DEKIK-01',
        e: 'event-A',
      },
      SECRET
    );

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: validToken, selectedEventId: 'event-B' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('EVENT_MISMATCH');
    expect(insertMock).toHaveBeenCalled();
  });

  it('mengembalikan 200 SUCCESS untuk tiket publik yang valid dan belum check-in (atomic update)', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const validToken = signTicketPayload(
      {
        v: 1,
        t: 'pub',
        id: 'ticket-uuid-1',
        c: 'TIK-DEKIK-01',
        e: 'event-A',
      },
      SECRET
    );

    const mockMaybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: 'ticket-uuid-1',
        attendee_name: 'Dewi Lestari',
        ticket_code: 'TIK-DEKIK-01',
        is_checked_in: true,
        checked_in_at: new Date().toISOString(),
        ticket_tiers: { name: 'VIP Presale' },
        orders: { id: 'order-1', payment_status: 'paid', event_id: 'event-A' },
      },
      error: null,
    });

    const mockSelect = vi.fn().mockReturnValue({ maybeSingle: mockMaybeSingle });
    const mockEqCheckIn = vi.fn().mockReturnValue({ select: mockSelect });
    const mockEqId = vi.fn().mockReturnValue({ eq: mockEqCheckIn });
    const mockUpdate = vi.fn().mockReturnValue({ eq: mockEqId });
    const mockInsert = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'tickets') {
        return { update: mockUpdate };
      }
      if (table === 'scan_logs') {
        return { insert: mockInsert };
      }
      return {};
    }) as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: validToken, selectedEventId: 'event-A' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.status).toBe('SUCCESS');
    expect(json.guestName).toBe('Dewi Lestari');
    expect(mockInsert).toHaveBeenCalled();
  });

  it('mengembalikan 400 UNPAID dan membatalkan check-in jika tiket publik belum lunas', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const validToken = signTicketPayload(
      {
        v: 1,
        t: 'pub',
        id: 'ticket-uuid-unpaid',
        c: 'TIK-DEKIK-UNPAID',
        e: 'event-A',
      },
      SECRET
    );

    const mockRevertEq = vi.fn().mockResolvedValue({ error: null });
    const mockMaybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: 'ticket-uuid-unpaid',
        attendee_name: 'Budi',
        ticket_code: 'TIK-DEKIK-UNPAID',
        is_checked_in: true,
        checked_in_at: new Date().toISOString(),
        ticket_tiers: { name: 'Reguler' },
        orders: { id: 'order-2', payment_status: 'pending', event_id: 'event-A' },
      },
      error: null,
    });

    let updateCall = 0;
    const mockInsert = vi.fn().mockResolvedValue({ error: null });
    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'tickets') {
        return {
          update: () => {
            updateCall += 1;
            if (updateCall === 1) {
              return { eq: () => ({ eq: () => ({ select: () => ({ maybeSingle: mockMaybeSingle }) }) }) };
            }
            return { eq: mockRevertEq };
          },
        };
      }
      if (table === 'scan_logs') {
        return { insert: mockInsert };
      }
      return {};
    }) as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: validToken, selectedEventId: 'event-A' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('UNPAID');
    expect(mockRevertEq).toHaveBeenCalledWith('id', 'ticket-uuid-unpaid');
  });

  it('mengembalikan status ALREADY_CHECKED_IN jika tiket sudah pernah di-scan sebelumnya (anti-replay)', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const validToken = signTicketPayload(
      {
        v: 1,
        t: 'pub',
        id: 'ticket-uuid-1',
        c: 'TIK-DEKIK-01',
        e: 'event-A',
      },
      SECRET
    );

    const mockUpdateMaybeSingle = vi.fn().mockResolvedValue({ data: null, error: null });
    const mockQueryMaybeSingle = vi.fn().mockResolvedValue({
      data: {
        id: 'ticket-uuid-1',
        attendee_name: 'Dewi Lestari',
        is_checked_in: true,
        checked_in_at: '2026-11-04T10:00:00Z',
        ticket_tiers: { name: 'VIP Presale' },
      },
      error: null,
    });

    const mockInsert = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'tickets') {
        return {
          update: () => ({ eq: () => ({ eq: () => ({ select: () => ({ maybeSingle: mockUpdateMaybeSingle }) }) }) }),
          select: () => ({ eq: () => ({ maybeSingle: mockQueryMaybeSingle }) }),
        };
      }
      if (table === 'scan_logs') {
        return { insert: mockInsert };
      }
      return {};
    }) as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: validToken, selectedEventId: 'event-A' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(false);
    expect(json.status).toBe('ALREADY_CHECKED_IN');
    expect(json.alreadyCheckedIn).toBe(true);
    expect(json.checkedInAt).toBe('2026-11-04T10:00:00Z');
  });

  it('menolak kode legacy dengan karakter berbahaya sebelum menyentuh database', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: 'TIK-1,id.eq.other-uuid' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(supabase.from).not.toHaveBeenCalled();
  });

  it('menolak tiket legacy yang belum lunas (UNPAID) tanpa menandai check-in', async () => {
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'admin-123' } },
      error: null,
    } as never);

    const mockUpdate = vi.fn();
    const mockInsert = vi.fn().mockResolvedValue({ error: null });

    vi.mocked(supabase.from).mockImplementation(((table: string) => {
      if (table === 'tickets') {
        return {
          select: () => ({
            eq: () => ({
              maybeSingle: vi.fn().mockResolvedValue({
                data: {
                  id: 'legacy-ticket-1',
                  attendee_name: 'Siti',
                  ticket_code: 'TIK-LEGACY-1',
                  is_checked_in: false,
                  ticket_tiers: { name: 'Reguler' },
                  orders: { id: 'ord-1', payment_status: 'pending', event_id: 'event-A' },
                },
                error: null,
              }),
            }),
          }),
          update: mockUpdate,
        };
      }
      if (table === 'scan_logs') {
        return { insert: mockInsert };
      }
      return {};
    }) as never);

    const req = new Request('http://localhost/api/tickets/checkin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer admin-token',
      },
      body: JSON.stringify({ scannedCode: 'TIK-LEGACY-1', selectedEventId: 'event-A' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const json = await res.json();
    expect(json.status).toBe('UNPAID');
    expect(mockUpdate).not.toHaveBeenCalled();
  });
});
