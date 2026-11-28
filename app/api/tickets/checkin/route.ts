import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { getQrSecret, verifyTicketPayload } from '@/lib/ticket-crypto';
import { getGlobalConfig } from '@/lib/config';
import {
  checkRateLimit,
  getServerDbClient,
  verifyAdminAccess,
} from '@/lib/supabase-server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_LEGACY_CODE_REGEX = /^[A-Za-z0-9_-]{1,128}$/;

interface OrderJoin {
  id?: string;
  order_number?: string;
  payment_status?: string;
  event_id?: string;
}

interface TierJoin {
  name?: string;
}

interface GuestJoin {
  id?: string;
  name?: string;
  category?: string;
}

interface TicketRow {
  id: string;
  attendee_name: string;
  ticket_code: string;
  is_checked_in: boolean;
  checked_in_at?: string | null;
  order_id?: string;
  ticket_tier_id?: string;
  ticket_tiers?: TierJoin | TierJoin[] | null;
  orders?: OrderJoin | OrderJoin[] | null;
}

interface InvitationRow {
  id: string;
  guest_id?: string;
  event_id?: string;
  checked_in: boolean;
  checked_in_at?: string | null;
  guests?: GuestJoin | GuestJoin[] | null;
}

function unwrapSingle<T>(val: T | T[] | null | undefined): T | null {
  if (!val) return null;
  return Array.isArray(val) ? val[0] ?? null : val;
}

async function recordScanLog(
  db: SupabaseClient,
  data: {
    event_id?: string;
    ticket_id?: string;
    invitation_id?: string;
    ticket_code: string;
    scan_status: 'success' | 'already_checked_in' | 'event_mismatch' | 'unpaid' | 'legacy';
    scanned_by: string;
    metadata?: Record<string, unknown>;
  }
) {
  try {
    await db.from('scan_logs').insert(data);
  } catch (err) {
    console.error('[ScanLog Error]: Gagal menyimpan log pemindaian:', err);
  }
}

async function findLegacyTicket(db: SupabaseClient, targetCode: string): Promise<TicketRow | null> {
  const selectCols =
    'id, attendee_name, ticket_code, is_checked_in, checked_in_at, ticket_tiers(name), orders(id, payment_status, event_id)';

  const byCode = await db
    .from('tickets')
    .select(selectCols)
    .eq('ticket_code', targetCode)
    .maybeSingle();
  if (byCode.data) return byCode.data as TicketRow;

  const byHash = await db
    .from('tickets')
    .select(selectCols)
    .eq('qr_code_hash', targetCode)
    .maybeSingle();
  if (byHash.data) return byHash.data as TicketRow;

  if (UUID_REGEX.test(targetCode)) {
    const byId = await db
      .from('tickets')
      .select(selectCols)
      .eq('id', targetCode)
      .maybeSingle();
    if (byId.data) return byId.data as TicketRow;
  }

  return null;
}

async function findLegacyInvitation(
  db: SupabaseClient,
  targetCode: string,
  selectedEventId?: string
): Promise<InvitationRow | null> {
  if (!UUID_REGEX.test(targetCode)) {
    return null;
  }

  const selectCols = 'id, guest_id, event_id, checked_in, checked_in_at, guests(name, category)';

  const byId = await db
    .from('invitations')
    .select(selectCols)
    .eq('id', targetCode)
    .maybeSingle();
  if (byId.data) return byId.data as InvitationRow;

  let byGuestQuery = db
    .from('invitations')
    .select(selectCols)
    .eq('guest_id', targetCode);

  if (selectedEventId) {
    byGuestQuery = byGuestQuery.eq('event_id', selectedEventId);
  }

  const byGuest = await byGuestQuery.limit(1).maybeSingle();
  return (byGuest.data as InvitationRow | null) ?? null;
}

export async function POST(req: Request | NextRequest) {
  try {
    // 1. Otorisasi Sesi Petugas / Admin
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Sesi admin terautentikasi diperlukan.' },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Sesi admin terautentikasi diperlukan.' },
        { status: 401 }
      );
    }

    const adminCheck = await verifyAdminAccess(user);
    if (!adminCheck.allowed) {
      return NextResponse.json(
        { success: false, error: `Forbidden: ${adminCheck.reason || 'Akses ditolak.'}` },
        { status: 403 }
      );
    }

    // 2. Pembatasan Laju (Rate Limiting) per Petugas
    if (!checkRateLimit('checkin', user.id, 120, 60000)) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan pemindaian. Mohon tunggu sejenak.' },
        { status: 429 }
      );
    }

    // 3. Baca Payload Request
    const body = (await req.json().catch(() => ({}))) as {
      scannedCode?: unknown;
      selectedEventId?: unknown;
    };
    const scannedCode = typeof body.scannedCode === 'string' ? body.scannedCode : '';
    const selectedEventId =
      typeof body.selectedEventId === 'string' && body.selectedEventId.trim()
        ? body.selectedEventId.trim()
        : undefined;

    const trimmedCode = scannedCode.trim();
    if (!trimmedCode) {
      return NextResponse.json(
        { success: false, message: 'Kode tiket tidak boleh kosong.' },
        { status: 400 }
      );
    }

    const secret = getQrSecret();
    const db = getServerDbClient(token);

    // 4. Deteksi Format Token: Bertanda Tangan (Format Baru) vs Legacy
    const isSignedToken = trimmedCode.includes('.') && trimmedCode.split('.').length === 2;

    if (isSignedToken) {
      // 4.1 Verifikasi Kriptografis HMAC-SHA256 (0-DB Query jika gagal)
      const verification = verifyTicketPayload(trimmedCode, secret);

      if (!verification.valid || !verification.payload) {
        console.warn('[Checkin Security Alert] Invalid ticket signature rejected:', {
          codePreview: trimmedCode.slice(0, 20) + '...',
          scannedBy: user.id,
          time: new Date().toISOString(),
        });

        return NextResponse.json(
          {
            success: false,
            status: 'INVALID_SIGNATURE',
            message: 'Tanda tangan tiket tidak valid atau palsu.',
          },
          { status: 400 }
        );
      }

      const payload = verification.payload;

      // 4.2 Cek Kesesuaian Pementasan (Event Mismatch)
      if (selectedEventId && payload.e && payload.e !== selectedEventId) {
        await recordScanLog(db, {
          event_id: payload.e,
          ticket_code: payload.c,
          scan_status: 'event_mismatch',
          scanned_by: user.id,
          metadata: { expected_event_id: selectedEventId },
        });

        return NextResponse.json(
          {
            success: false,
            status: 'EVENT_MISMATCH',
            message: 'Tiket ini terdaftar untuk pementasan lain, bukan pementasan yang sedang dipilih.',
          },
          { status: 400 }
        );
      }

      const nowIso = new Date().toISOString();

      // 4.3 Eksekusi Check-in Atomik untuk Tiket Publik ('pub')
      if (payload.t === 'pub') {
        const { data: updatedTicket } = await db
          .from('tickets')
          .update({ is_checked_in: true, checked_in_at: nowIso })
          .eq('id', payload.id)
          .eq('is_checked_in', false)
          .select(
            'id, attendee_name, ticket_code, is_checked_in, checked_in_at, order_id, ticket_tier_id, ticket_tiers(name), orders(id, order_number, payment_status, event_id)'
          )
          .maybeSingle();

        if (updatedTicket) {
          const typed = updatedTicket as TicketRow;
          const order = unwrapSingle(typed.orders);
          const tier = unwrapSingle(typed.ticket_tiers);

          // Defense-in-depth: cocokkan event_id di database dengan pementasan terpilih
          if (selectedEventId && order?.event_id && order.event_id !== selectedEventId) {
            await db
              .from('tickets')
              .update({ is_checked_in: false, checked_in_at: null })
              .eq('id', payload.id);

            await recordScanLog(db, {
              event_id: order.event_id,
              ticket_id: payload.id,
              ticket_code: payload.c,
              scan_status: 'event_mismatch',
              scanned_by: user.id,
              metadata: { expected_event_id: selectedEventId },
            });

            return NextResponse.json(
              {
                success: false,
                status: 'EVENT_MISMATCH',
                message: 'Tiket ini terdaftar untuk pementasan lain, bukan pementasan yang sedang dipilih.',
              },
              { status: 400 }
            );
          }

          // Cek kelunasan pesanan
          if (order && order.payment_status !== 'paid') {
            await db
              .from('tickets')
              .update({ is_checked_in: false, checked_in_at: null })
              .eq('id', payload.id);

            await recordScanLog(db, {
              event_id: payload.e,
              ticket_id: payload.id,
              ticket_code: payload.c,
              scan_status: 'unpaid',
              scanned_by: user.id,
            });

            return NextResponse.json(
              {
                success: false,
                status: 'UNPAID',
                message: `Pesanan tiket belum lunas (Status: ${order?.payment_status || 'Belum Lunas'}).`,
              },
              { status: 400 }
            );
          }

          await recordScanLog(db, {
            event_id: payload.e,
            ticket_id: payload.id,
            ticket_code: payload.c,
            scan_status: 'success',
            scanned_by: user.id,
          });

          return NextResponse.json({
            success: true,
            status: 'SUCCESS',
            message: 'Check-in E-Tiket Berhasil!',
            guestName: typed.attendee_name,
            category: tier?.name ? `Tiket ${tier.name}` : 'E-Tiket',
          });
        }

        const { data: existingTicket } = await db
          .from('tickets')
          .select('id, attendee_name, is_checked_in, checked_in_at, ticket_tiers(name)')
          .eq('id', payload.id)
          .maybeSingle();

        if (existingTicket && existingTicket.is_checked_in) {
          await recordScanLog(db, {
            event_id: payload.e,
            ticket_id: payload.id,
            ticket_code: payload.c,
            scan_status: 'already_checked_in',
            scanned_by: user.id,
          });

          const existingTier = unwrapSingle((existingTicket as TicketRow).ticket_tiers);
          return NextResponse.json({
            success: false,
            status: 'ALREADY_CHECKED_IN',
            alreadyCheckedIn: true,
            message: 'Tiket sudah pernah di-scan sebelumnya.',
            guestName: existingTicket.attendee_name,
            category: existingTier?.name ? `Tiket ${existingTier.name}` : 'E-Tiket',
            checkedInAt: existingTicket.checked_in_at,
          });
        }

        return NextResponse.json(
          { success: false, status: 'NOT_FOUND', message: 'Tiket tidak ditemukan di database.' },
          { status: 404 }
        );
      }

      // 4.4 Eksekusi Check-in Atomik untuk Undangan VIP ('vip')
      if (payload.t === 'vip') {
        const { data: updatedInv } = await db
          .from('invitations')
          .update({ rsvp_status: 'attending', checked_in: true, checked_in_at: nowIso })
          .eq('id', payload.id)
          .eq('checked_in', false)
          .select('id, guest_id, checked_in, checked_in_at, guests(id, name, category)')
          .maybeSingle();

        if (updatedInv) {
          const guestInfo = unwrapSingle((updatedInv as InvitationRow).guests);
          await recordScanLog(db, {
            event_id: payload.e,
            invitation_id: payload.id,
            ticket_code: payload.c,
            scan_status: 'success',
            scanned_by: user.id,
          });

          return NextResponse.json({
            success: true,
            status: 'SUCCESS',
            message: 'Check-in Undangan Digital sukses!',
            guestName: guestInfo?.name || 'Tamu Undangan',
            category: guestInfo?.category || 'Undangan Digital',
          });
        }

        const { data: existingInv } = await db
          .from('invitations')
          .select('id, checked_in, checked_in_at, guests(name, category)')
          .eq('id', payload.id)
          .maybeSingle();

        if (existingInv && existingInv.checked_in) {
          const guestInfo = unwrapSingle((existingInv as InvitationRow).guests);
          await recordScanLog(db, {
            event_id: payload.e,
            invitation_id: payload.id,
            ticket_code: payload.c,
            scan_status: 'already_checked_in',
            scanned_by: user.id,
          });

          return NextResponse.json({
            success: false,
            status: 'ALREADY_CHECKED_IN',
            alreadyCheckedIn: true,
            message: 'Tamu undangan sudah pernah check-in sebelumnya.',
            guestName: guestInfo?.name || 'Tamu Undangan',
            category: guestInfo?.category || 'Undangan Digital',
            checkedInAt: existingInv.checked_in_at,
          });
        }

        return NextResponse.json(
          { success: false, status: 'NOT_FOUND', message: 'Undangan digital tidak ditemukan.' },
          { status: 404 }
        );
      }
    }

    // 5. Penanganan Tiket Format Lama (Legacy Ticket Fallback)
    const config = await getGlobalConfig();
    if (!config.allowLegacyTickets) {
      return NextResponse.json(
        {
          success: false,
          status: 'LEGACY_REJECTED',
          message: 'Format tiket lama sudah ditutup. Mohon gunakan tiket terbaru berstempel resmi.',
        },
        { status: 400 }
      );
    }

    let targetCode = trimmedCode;
    try {
      const parsedLegacy = JSON.parse(trimmedCode) as Record<string, unknown>;
      if (typeof parsedLegacy.ticket_code === 'string') targetCode = parsedLegacy.ticket_code.trim();
      else if (typeof parsedLegacy.invId === 'string') targetCode = parsedLegacy.invId.trim();
      else if (typeof parsedLegacy.id === 'string') targetCode = parsedLegacy.id.trim();
    } catch {
      // Tetap gunakan trimmedCode biasa
    }

    // Tolak karakter berbahaya (mencegah manipulasi query filter)
    if (!SAFE_LEGACY_CODE_REGEX.test(targetCode)) {
      return NextResponse.json(
        {
          success: false,
          status: 'NOT_FOUND',
          message: 'Format kode tiket tidak valid.',
        },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    // 5.1 Cek tiket publik legacy secara aman tanpa interpolasi .or()
    const matchedLegacyTicket = await findLegacyTicket(db, targetCode);
    if (matchedLegacyTicket) {
      const legacyOrder = unwrapSingle(matchedLegacyTicket.orders);
      const legacyTier = unwrapSingle(matchedLegacyTicket.ticket_tiers);

      if (selectedEventId && legacyOrder?.event_id && legacyOrder.event_id !== selectedEventId) {
        await recordScanLog(db, {
          event_id: legacyOrder.event_id,
          ticket_id: matchedLegacyTicket.id,
          ticket_code: matchedLegacyTicket.ticket_code,
          scan_status: 'event_mismatch',
          scanned_by: user.id,
          metadata: { expected_event_id: selectedEventId, legacy: true },
        });

        return NextResponse.json(
          {
            success: false,
            status: 'EVENT_MISMATCH',
            message: 'Tiket ini terdaftar untuk pementasan lain, bukan pementasan yang sedang dipilih.',
          },
          { status: 400 }
        );
      }

      if (legacyOrder && legacyOrder.payment_status !== 'paid') {
        await recordScanLog(db, {
          event_id: legacyOrder.event_id,
          ticket_id: matchedLegacyTicket.id,
          ticket_code: matchedLegacyTicket.ticket_code,
          scan_status: 'unpaid',
          scanned_by: user.id,
          metadata: { legacy: true },
        });

        return NextResponse.json(
          {
            success: false,
            status: 'UNPAID',
            message: `Pesanan tiket belum lunas (Status: ${legacyOrder.payment_status || 'Belum Lunas'}).`,
          },
          { status: 400 }
        );
      }

      if (matchedLegacyTicket.is_checked_in) {
        await recordScanLog(db, {
          event_id: legacyOrder?.event_id,
          ticket_id: matchedLegacyTicket.id,
          ticket_code: matchedLegacyTicket.ticket_code,
          scan_status: 'already_checked_in',
          scanned_by: user.id,
          metadata: { legacy: true },
        });

        return NextResponse.json({
          success: false,
          status: 'ALREADY_CHECKED_IN',
          alreadyCheckedIn: true,
          message: 'Tiket sudah pernah di-scan sebelumnya.',
          guestName: matchedLegacyTicket.attendee_name,
          category: legacyTier?.name ? `Tiket ${legacyTier.name}` : 'E-Tiket',
          checkedInAt: matchedLegacyTicket.checked_in_at,
        });
      }

      // Atomic conditional update anti-race
      const { data: updatedLegacy } = await db
        .from('tickets')
        .update({ is_checked_in: true, checked_in_at: nowIso })
        .eq('id', matchedLegacyTicket.id)
        .eq('is_checked_in', false)
        .select('id, attendee_name, ticket_code')
        .maybeSingle();

      if (!updatedLegacy) {
        return NextResponse.json({
          success: false,
          status: 'ALREADY_CHECKED_IN',
          alreadyCheckedIn: true,
          message: 'Tiket sudah pernah di-scan sebelumnya.',
          guestName: matchedLegacyTicket.attendee_name,
        });
      }

      await recordScanLog(db, {
        event_id: legacyOrder?.event_id,
        ticket_id: matchedLegacyTicket.id,
        ticket_code: matchedLegacyTicket.ticket_code,
        scan_status: 'legacy',
        scanned_by: user.id,
      });

      return NextResponse.json({
        success: true,
        status: 'LEGACY_ACCEPTED',
        warning: 'Format Tiket Lama (Legacy)',
        message: 'Check-in Tiket Lama Berhasil',
        guestName: matchedLegacyTicket.attendee_name,
        category: legacyTier?.name || 'E-Tiket',
      });
    }

    // 5.2 Cek undangan VIP legacy secara aman
    const matchedLegacyInv = await findLegacyInvitation(db, targetCode, selectedEventId);
    if (matchedLegacyInv) {
      const guestInfo = unwrapSingle(matchedLegacyInv.guests);

      if (selectedEventId && matchedLegacyInv.event_id && matchedLegacyInv.event_id !== selectedEventId) {
        await recordScanLog(db, {
          event_id: matchedLegacyInv.event_id,
          invitation_id: matchedLegacyInv.id,
          ticket_code: targetCode,
          scan_status: 'event_mismatch',
          scanned_by: user.id,
          metadata: { expected_event_id: selectedEventId, legacy: true },
        });

        return NextResponse.json(
          {
            success: false,
            status: 'EVENT_MISMATCH',
            message: 'Undangan ini terdaftar untuk pementasan lain.',
          },
          { status: 400 }
        );
      }

      if (matchedLegacyInv.checked_in) {
        await recordScanLog(db, {
          event_id: matchedLegacyInv.event_id,
          invitation_id: matchedLegacyInv.id,
          ticket_code: targetCode,
          scan_status: 'already_checked_in',
          scanned_by: user.id,
          metadata: { legacy: true },
        });

        return NextResponse.json({
          success: false,
          status: 'ALREADY_CHECKED_IN',
          alreadyCheckedIn: true,
          message: 'Tamu undangan sudah pernah check-in sebelumnya.',
          guestName: guestInfo?.name || 'Tamu Undangan',
          category: guestInfo?.category || 'Undangan Digital',
          checkedInAt: matchedLegacyInv.checked_in_at,
        });
      }

      const { data: updatedLegacyInv } = await db
        .from('invitations')
        .update({ rsvp_status: 'attending', checked_in: true, checked_in_at: nowIso })
        .eq('id', matchedLegacyInv.id)
        .eq('checked_in', false)
        .select('id')
        .maybeSingle();

      if (!updatedLegacyInv) {
        return NextResponse.json({
          success: false,
          status: 'ALREADY_CHECKED_IN',
          alreadyCheckedIn: true,
          message: 'Tamu undangan sudah pernah check-in sebelumnya.',
          guestName: guestInfo?.name || 'Tamu Undangan',
        });
      }

      await recordScanLog(db, {
        event_id: matchedLegacyInv.event_id,
        invitation_id: matchedLegacyInv.id,
        ticket_code: targetCode,
        scan_status: 'legacy',
        scanned_by: user.id,
      });

      return NextResponse.json({
        success: true,
        status: 'LEGACY_ACCEPTED',
        warning: 'Format Tiket Lama (Legacy)',
        message: 'Check-in Undangan Digital Lama Berhasil',
        guestName: guestInfo?.name || 'Tamu Undangan',
        category: guestInfo?.category || 'Undangan Digital',
      });
    }

    return NextResponse.json(
      {
        success: false,
        status: 'NOT_FOUND',
        message: 'Kode tiket atau QR tidak terdaftar dalam pementasan ini.',
      },
      { status: 404 }
    );
  } catch (error) {
    console.error('[Checkin Error]:', error);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan sistem saat memproses check-in.' },
      { status: 500 }
    );
  }
}
