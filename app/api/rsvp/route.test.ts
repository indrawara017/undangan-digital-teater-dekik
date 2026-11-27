import { describe, it, expect, vi, beforeEach } from 'vitest';
import { POST } from './route';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: vi.fn(),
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

  it('memperbarui hanya rsvp_status ketika invitationId dan guestId cocok', async () => {
    const updateSpy = vi.fn().mockReturnValue({
      eq: () => ({
        eq: () => ({
          select: () => ({
            maybeSingle: vi.fn().mockResolvedValue({
              data: { id: INV_ID, rsvp_status: 'attending' },
              error: null,
            }),
          }),
        }),
      }),
    });

    vi.mocked(supabase.from).mockReturnValue({ update: updateSpy } as never);

    const req = new Request('http://localhost/api/rsvp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '10.0.2.2' },
      body: JSON.stringify({ invitationId: INV_ID, guestId: GUEST_ID, status: 'attending' }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.success).toBe(true);
    expect(updateSpy).toHaveBeenCalledWith({ rsvp_status: 'attending' });
  });
});
