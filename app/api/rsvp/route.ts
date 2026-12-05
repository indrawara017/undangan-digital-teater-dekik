import { NextResponse } from 'next/server';
import {
  apiError,
  rsvpPayloadSchema,
  withRateLimit,
  withValidation,
} from '@/lib/api';
import { RATE_LIMITS } from '@/lib/config/limits';
import { createAdminClient, getServerDbClient } from '@/lib/supabase-server';

interface UpdatedRsvpRow {
  id: string;
  rsvp_status: 'attending' | 'declined';
}

export const POST = withRateLimit(
  RATE_LIMITS.rsvp,
  withValidation(rsvpPayloadSchema, async (_req, { invitationId, guestId, status }) => {
    try {
      const adminClient = process.env.VITEST === 'true' ? null : createAdminClient();
      const db = adminClient ?? getServerDbClient();

      let updated: UpdatedRsvpRow | null = null;
      let error: { code?: string; message?: string } | null = null;

      if (adminClient || typeof db.rpc !== 'function') {
        // Service Role (atau mock unit test tanpa rpc): update langsung kolom rsvp_status
        const result = await db
          .from('invitations')
          .update({ rsvp_status: status })
          .eq('id', invitationId)
          .eq('guest_id', guestId)
          .select('id, rsvp_status')
          .maybeSingle();
        updated = (result.data as UpdatedRsvpRow | null) ?? null;
        error = result.error;
      } else {
        // Fallback anon tanpa SUPABASE_SERVICE_ROLE_KEY: gunakan RPC terbatas yang hanya
        // memperbolehkan pembaruan rsvp_status ('attending'|'declined') bila (id, guest_id) cocok
        const rpcResult = await db
          .rpc('update_guest_rsvp', {
            p_invitation_id: invitationId,
            p_guest_id: guestId,
            p_status: status,
          })
          .maybeSingle();
        updated = (rpcResult.data as UpdatedRsvpRow | null) ?? null;
        error = rpcResult.error;
      }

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
