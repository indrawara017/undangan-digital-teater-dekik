import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, extractClientIp, getServerDbClient } from '@/lib/supabase-server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(req: Request | NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    if (!checkRateLimit('rsvp', ip, 30, 60000)) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan konfirmasi. Mohon tunggu sebentar.' },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      invitationId?: unknown;
      guestId?: unknown;
      status?: unknown;
    };

    const invitationId = typeof body.invitationId === 'string' ? body.invitationId.trim() : '';
    const guestId = typeof body.guestId === 'string' ? body.guestId.trim() : '';
    const status = body.status;

    if (!UUID_REGEX.test(invitationId) || !UUID_REGEX.test(guestId)) {
      return NextResponse.json(
        { success: false, error: 'Identitas undangan atau tamu tidak valid.' },
        { status: 400 }
      );
    }

    if (status !== 'attending' && status !== 'declined') {
      return NextResponse.json(
        { success: false, error: 'Status RSVP harus attending atau declined.' },
        { status: 400 }
      );
    }

    const db = getServerDbClient();

    // Update hanya kolom rsvp_status dengan mencocokkan invitationId + guestId
    const { data: updated, error } = await db
      .from('invitations')
      .update({ rsvp_status: status })
      .eq('id', invitationId)
      .eq('guest_id', guestId)
      .select('id, rsvp_status')
      .maybeSingle();

    if (error) {
      console.error('[RSVP API Error]:', error);
      return NextResponse.json(
        { success: false, error: 'Gagal memperbarui konfirmasi kehadiran.' },
        { status: 500 }
      );
    }

    if (!updated) {
      return NextResponse.json(
        { success: false, error: 'Undangan tidak ditemukan.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      rsvp_status: updated.rsvp_status,
    });
  } catch (err) {
    console.error('[RSVP API Error]:', err);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat memproses RSVP.' },
      { status: 500 }
    );
  }
}
