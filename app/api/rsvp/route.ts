import { NextResponse } from 'next/server';
import {
  apiError,
  rsvpPayloadSchema,
  withRateLimit,
  withValidation,
} from '@/lib/api';
import { RATE_LIMITS } from '@/lib/config/limits';
import { getServerDbClient } from '@/lib/supabase-server';

export const POST = withRateLimit(
  RATE_LIMITS.rsvp,
  withValidation(rsvpPayloadSchema, async (_req, { invitationId, guestId, status }) => {
    try {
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
        return apiError(
          'RSVP_UPDATE_FAILED',
          'Gagal memperbarui konfirmasi kehadiran.',
          500,
        );
      }

      if (!updated) {
        return apiError('NOT_FOUND', 'Undangan tidak ditemukan.', 404);
      }

      return NextResponse.json({
        success: true,
        rsvp_status: updated.rsvp_status,
      });
    } catch (err) {
      console.error('[RSVP API Error]:', err);
      return apiError(
        'INTERNAL_ERROR',
        'Terjadi kesalahan saat memproses RSVP.',
        500,
      );
    }
  }),
);
