import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
    rpc: vi.fn(),
  },
}));

describe('POST /api/rsvp', () => {
  const INV_ID = '11111111-1111-1111-1111-111111111111';
  const GUEST_ID = '22222222-2222-2222-2222-222222222222';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menolak status RSVP yang tidak valid', async () => {
    const req = new Request('http://localhost/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.2.1' },
      body: JSON.stringify({ invitationId: INV_ID, guestId: GUEST_ID, status: 'checked_in' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
  });

  it('memperbarui rsvp_status melalui RPC terbatas update_guest_rsvp ketika tanpa service role', async () => {
    vi.mocked(supabase.rpc).mockReturnValue({
      maybeSingle: vi.fn().mockResolvedValue({
        data: { id: INV_ID, rsvp_status: 'attending' },
        error: null,
      }),
    } as never);

    const req = new Request('http://localhost/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.2.2' },
      body: JSON.stringify({ invitationId: INV_ID, guestId: GUEST_ID, status: 'attending' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(json.rsvp_status).toBe('attending');
    expect(supabase.rpc).toHaveBeenCalledWith('update_guest_rsvp', {
      p_invitation_id: INV_ID,
      p_guest_id: GUEST_ID,
      p_status: 'attending',
    });
  });

  it('mengembalikan 404 NOT_FOUND apabila pasangan invitationId dan guestId tidak cocok', async () => {
    vi.mocked(supabase.rpc).mockReturnValue({
      maybeSingle: vi.fn().mockResolvedValue({
        data: null,
        error: null,
      }),
    } as never);

    const req = new Request('http://localhost/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.2.3' },
      body: JSON.stringify({ invitationId: INV_ID, guestId: GUEST_ID, status: 'declined' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(404);
    const json = await res.json();
    expect(json.code).toBe('NOT_FOUND');
  });

  it('mengembalikan 500 RSVP_UPDATE_FAILED apabila database mengembalikan error', async () => {
    vi.mocked(supabase.rpc).mockReturnValue({
      maybeSingle: vi.fn().mockResolvedValue({
        data: null,
        error: { code: '42501', message: 'permission denied' },
      }),
    } as never);

    const req = new Request('http://localhost/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.2.4' },
      body: JSON.stringify({ invitationId: INV_ID, guestId: GUEST_ID, status: 'attending' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(500);
    const json = await res.json();
    expect(json.code).toBe('RSVP_UPDATE_FAILED');
  });
});
