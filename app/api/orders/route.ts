import crypto from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getGlobalConfig } from '@/lib/config';
import { resolveOrderExpiryHours, sanitizePaymentMethod } from '@/lib/payment';
import { checkRateLimit, createAdminClient, extractClientIp, getServerDbClient } from '@/lib/supabase-server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface OrderItemInput {
  tierId: string;
  attendees: string[];
}

interface TierRecord {
  id: string;
  event_id: string;
  name: string;
  price: number;
  available_quota: number;
  max_per_order: number;
  sales_start?: string | null;
  sales_end?: string | null;
  is_active: boolean;
}

function generateOrderNumber(): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = (now.getMonth() + 1).toString().padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${y}${m}-${rand}`;
}

function generateTicketCode(): string {
  return 'TIK-' + crypto.randomBytes(4).toString('hex').toUpperCase();
}

function generateQRHash(): string {
  return crypto.randomUUID().replace(/-/g, '').substring(0, 24);
}

async function rollbackDecrementedTiers(
  db: SupabaseClient,
  decremented: Array<{ tierId: string; qty: number }>
): Promise<void> {
  if (decremented.length === 0) return;

  const adminClient = createAdminClient();
  const client = adminClient || db;

  for (const item of decremented) {
    try {
      const { error: rpcErr } = await client.rpc('restore_tier_quota', {
        p_tier_id: item.tierId,
        p_quantity: item.qty,
      });

      if (!rpcErr) continue;

      if (adminClient) {
        const { data: tierRow } = await adminClient
          .from('ticket_tiers')
          .select('available_quota')
          .eq('id', item.tierId)
          .maybeSingle();

        if (tierRow && typeof tierRow.available_quota === 'number') {
          await adminClient
            .from('ticket_tiers')
            .update({ available_quota: tierRow.available_quota + item.qty })
            .eq('id', item.tierId);
        }
      }
    } catch (rollbackErr) {
      console.error('[Orders Rollback Error]: Gagal memulihkan kuota tier:', item.tierId, rollbackErr);
    }
  }
}

export async function POST(req: Request | NextRequest) {
  try {
    const ip = extractClientIp(req.headers);
    if (!checkRateLimit('orders', ip, 20, 60000)) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak permintaan pemesanan. Mohon tunggu sebentar.' },
        { status: 429 }
      );
    }

    const body = (await req.json().catch(() => ({}))) as {
      eventId?: unknown;
      buyerName?: unknown;
      buyerPhone?: unknown;
      buyerEmail?: unknown;
      paymentMethod?: unknown;
      items?: unknown;
    };

    const eventId = typeof body.eventId === 'string' ? body.eventId.trim() : '';
    const buyerName = typeof body.buyerName === 'string' ? body.buyerName.trim() : '';
    const buyerPhone = typeof body.buyerPhone === 'string' ? body.buyerPhone.trim() : '';
    const buyerEmail = typeof body.buyerEmail === 'string' ? body.buyerEmail.trim() : '';

    if (!UUID_REGEX.test(eventId)) {
      return NextResponse.json(
        { success: false, error: 'ID pementasan tidak valid.' },
        { status: 400 }
      );
    }

    if (buyerName.length < 2 || buyerName.length > 120) {
      return NextResponse.json(
        { success: false, error: 'Nama lengkap pembeli harus diisi (2–120 karakter).' },
        { status: 400 }
      );
    }

    const phoneDigits = buyerPhone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 8 || phoneDigits.length > 20) {
      return NextResponse.json(
        { success: false, error: 'Nomor WhatsApp pembeli tidak valid.' },
        { status: 400 }
      );
    }

    if (buyerEmail && (!EMAIL_REGEX.test(buyerEmail) || buyerEmail.length > 120)) {
      return NextResponse.json(
        { success: false, error: 'Format email pembeli tidak valid.' },
        { status: 400 }
      );
    }

    if (!Array.isArray(body.items) || body.items.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Pilih minimal 1 tiket untuk dipesan.' },
        { status: 400 }
      );
    }

    // Normalisasi & gabungkan item per tierId
    const mergedByTier = new Map<string, string[]>();
    for (const rawItem of body.items) {
      if (!rawItem || typeof rawItem !== 'object') {
        return NextResponse.json(
          { success: false, error: 'Format item tiket tidak valid.' },
          { status: 400 }
        );
      }
      const itemObj = rawItem as Partial<OrderItemInput>;
      const tierId = typeof itemObj.tierId === 'string' ? itemObj.tierId.trim() : '';
      if (!UUID_REGEX.test(tierId) || !Array.isArray(itemObj.attendees) || itemObj.attendees.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Kategori tiket atau jumlah pemegang tiket tidak valid.' },
          { status: 400 }
        );
      }

      const cleanedAttendees: string[] = [];
      for (const name of itemObj.attendees) {
        if (typeof name !== 'string' || !name.trim() || name.trim().length > 120) {
          return NextResponse.json(
            { success: false, error: 'Semua nama pemegang tiket harus diisi (maks 120 karakter).' },
            { status: 400 }
          );
        }
        cleanedAttendees.push(name.trim());
      }

      const existing = mergedByTier.get(tierId) || [];
      mergedByTier.set(tierId, [...existing, ...cleanedAttendees]);
    }

    if (mergedByTier.size === 0) {
      return NextResponse.json(
        { success: false, error: 'Pilih minimal 1 tiket untuk dipesan.' },
        { status: 400 }
      );
    }

    const db = getServerDbClient();

    // 1. Verifikasi event ada
    const { data: eventRow, error: eventErr } = await db
      .from('events')
      .select('id, title')
      .eq('id', eventId)
      .maybeSingle();

    if (eventErr || !eventRow) {
      return NextResponse.json(
        { success: false, error: 'Pementasan tidak ditemukan.' },
        { status: 404 }
      );
    }

    // 2. Ambil seluruh tier aktif untuk event ini dari DB (sumber kebenaran harga & kuota)
    const requestedTierIds = [...mergedByTier.keys()];
    const { data: tierRows, error: tierErr } = await db
      .from('ticket_tiers')
      .select('id, event_id, name, price, available_quota, max_per_order, sales_start, sales_end, is_active')
      .eq('event_id', eventId)
      .in('id', requestedTierIds);

    if (tierErr || !tierRows || tierRows.length !== requestedTierIds.length) {
      return NextResponse.json(
        { success: false, error: 'Satu atau lebih kategori tiket tidak ditemukan untuk pementasan ini.' },
        { status: 400 }
      );
    }

    const tierMap = new Map<string, TierRecord>();
    for (const row of tierRows as TierRecord[]) {
      tierMap.set(row.id, row);
    }

    const nowMs = Date.now();
    let serverTotalAmount = 0;

    for (const [tierId, attendees] of mergedByTier.entries()) {
      const tier = tierMap.get(tierId);
      if (!tier || !tier.is_active) {
        return NextResponse.json(
          { success: false, error: `Kategori tiket "${tier?.name || tierId}" tidak aktif.` },
          { status: 400 }
        );
      }

      if (tier.sales_start && nowMs < new Date(tier.sales_start).getTime()) {
        return NextResponse.json(
          { success: false, error: `Penjualan tiket "${tier.name}" belum dimulai.` },
          { status: 400 }
        );
      }

      if (tier.sales_end && nowMs > new Date(tier.sales_end).getTime()) {
        return NextResponse.json(
          { success: false, error: `Penjualan tiket "${tier.name}" sudah berakhir.` },
          { status: 400 }
        );
      }

      if (attendees.length > tier.max_per_order) {
        return NextResponse.json(
          {
            success: false,
            error: `Maksimal pembelian untuk "${tier.name}" adalah ${tier.max_per_order} tiket per transaksi.`,
          },
          { status: 400 }
        );
      }

      if (attendees.length > tier.available_quota) {
        return NextResponse.json(
          {
            success: false,
            error: `Kuota tiket "${tier.name}" tidak mencukupi (tersisa ${tier.available_quota}).`,
          },
          { status: 409 }
        );
      }

      serverTotalAmount += Math.max(0, tier.price) * attendees.length;
    }

    // 3. Kurangi kuota secara atomik dan lacak untuk rollback jika terjadi kegagalan di tengah
    const decremented: Array<{ tierId: string; qty: number }> = [];
    for (const [tierId, attendees] of mergedByTier.entries()) {
      const { data: ok, error: rpcErr } = await db.rpc('decrease_quota_atomic', {
        p_tier_id: tierId,
        p_quantity: attendees.length,
      });

      if (rpcErr || ok === false) {
        await rollbackDecrementedTiers(db, decremented);
        const tierName = tierMap.get(tierId)?.name || 'Tiket';
        return NextResponse.json(
          {
            success: false,
            error: rpcErr
              ? `Gagal mengamankan kuota "${tierName}": ${rpcErr.message}`
              : `Kuota tiket "${tierName}" tidak mencukupi. Silakan muat ulang halaman.`,
          },
          { status: 409 }
        );
      }

      decremented.push({ tierId, qty: attendees.length });
    }

    // 4. Buat Order dengan total harga terhitung di server
    const orderNumber = generateOrderNumber();
    const config = await getGlobalConfig().catch(() => null);
    const expiryHours = resolveOrderExpiryHours(config);
    const expiresAt = new Date(nowMs + expiryHours * 60 * 60 * 1000).toISOString();
    const isFreeOrder = serverTotalAmount === 0;
    const paymentStatus = isFreeOrder ? 'paid' : 'pending';
    const paymentMethod = isFreeOrder
      ? 'free_ticket'
      : sanitizePaymentMethod(body.paymentMethod);
    const paidAt = isFreeOrder ? new Date(nowMs).toISOString() : null;

    const { data: order, error: orderErr } = await db
      .from('orders')
      .insert({
        order_number: orderNumber,
        event_id: eventId,
        buyer_name: buyerName,
        buyer_email: buyerEmail || null,
        buyer_phone: buyerPhone,
        total_amount: serverTotalAmount,
        payment_status: paymentStatus,
        payment_method: paymentMethod,
        paid_at: paidAt,
        expires_at: expiresAt,
      })
      .select('id, order_number, total_amount, expires_at')
      .single();

    if (orderErr || !order) {
      await rollbackDecrementedTiers(db, decremented);
      return NextResponse.json(
        { success: false, error: 'Gagal membuat pesanan. Silakan coba kembali.' },
        { status: 500 }
      );
    }

    // 5. Buat tiket individual
    const ticketInserts: Array<{
      order_id: string;
      ticket_tier_id: string;
      ticket_code: string;
      qr_code_hash: string;
      attendee_name: string;
    }> = [];

    for (const [tierId, attendees] of mergedByTier.entries()) {
      for (const attendeeName of attendees) {
        ticketInserts.push({
          order_id: order.id,
          ticket_tier_id: tierId,
          ticket_code: generateTicketCode(),
          qr_code_hash: generateQRHash(),
          attendee_name: attendeeName,
        });
      }
    }

    const { error: ticketErr } = await db.from('tickets').insert(ticketInserts);
    if (ticketErr) {
      await db.from('orders').delete().eq('id', order.id);
      await rollbackDecrementedTiers(db, decremented);
      return NextResponse.json(
        { success: false, error: 'Gagal menerbitkan tiket pesanan. Kuota telah dikembalikan.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        orderNumber: order.order_number,
        totalAmount: order.total_amount,
        expiresAt: order.expires_at,
        paymentStatus,
        paymentMethod,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('[Orders API Error]:', err);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan server saat memproses pesanan.' },
      { status: 500 }
    );
  }
}
