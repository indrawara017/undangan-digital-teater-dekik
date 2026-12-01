import crypto from 'node:crypto';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  apiError,
  orderCreateSchema,
  withRateLimit,
  withValidation,
} from '@/lib/api';
import { getGlobalConfig } from '@/lib/config';
import { RATE_LIMITS } from '@/lib/config/limits';
import { resolveOrderExpiryHours, sanitizePaymentMethod } from '@/lib/payment';
import { createAdminClient, getServerDbClient } from '@/lib/supabase-server';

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
  decremented: Array<{ tierId: string; qty: number }>,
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
      console.error(
        '[Orders Rollback Error]: Gagal memulihkan kuota tier:',
        item.tierId,
        rollbackErr,
      );
    }
  }
}

export const POST = withRateLimit(
  RATE_LIMITS.orders,
  withValidation(
    orderCreateSchema,
    async (_req, { eventId, buyerName, buyerPhone, buyerEmail, paymentMethod: rawPaymentMethod, items }) => {
      try {
        // Normalisasi & gabungkan item per tierId
        const mergedByTier = new Map<string, string[]>();
        for (const item of items) {
          const existing = mergedByTier.get(item.tierId) || [];
          mergedByTier.set(item.tierId, [...existing, ...item.attendees]);
        }

        const db = getServerDbClient();

        // 1. Verifikasi event ada
        const { data: eventRow, error: eventErr } = await db
          .from('events')
          .select('id, title')
          .eq('id', eventId)
          .maybeSingle();

        if (eventErr || !eventRow) {
          return apiError('EVENT_NOT_FOUND', 'Pementasan tidak ditemukan.', 404);
        }

        // 2. Ambil seluruh tier aktif untuk event ini dari DB (sumber kebenaran harga & kuota)
        const requestedTierIds = [...mergedByTier.keys()];
        const { data: tierRows, error: tierErr } = await db
          .from('ticket_tiers')
          .select(
            'id, event_id, name, price, available_quota, max_per_order, sales_start, sales_end, is_active',
          )
          .eq('event_id', eventId)
          .in('id', requestedTierIds);

        if (tierErr || !tierRows || tierRows.length !== requestedTierIds.length) {
          return apiError(
            'TIER_NOT_FOUND',
            'Satu atau lebih kategori tiket tidak ditemukan untuk pementasan ini.',
            400,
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
            return apiError(
              'TIER_INACTIVE',
              `Kategori tiket "${tier?.name || tierId}" tidak aktif.`,
              400,
            );
          }

          if (tier.sales_start && nowMs < new Date(tier.sales_start).getTime()) {
            return apiError(
              'SALES_NOT_STARTED',
              `Penjualan tiket "${tier.name}" belum dimulai.`,
              400,
            );
          }

          if (tier.sales_end && nowMs > new Date(tier.sales_end).getTime()) {
            return apiError(
              'SALES_ENDED',
              `Penjualan tiket "${tier.name}" sudah berakhir.`,
              400,
            );
          }

          if (attendees.length > tier.max_per_order) {
            return apiError(
              'MAX_PER_ORDER_EXCEEDED',
              `Maksimal pembelian untuk "${tier.name}" adalah ${tier.max_per_order} tiket per transaksi.`,
              400,
            );
          }

          if (attendees.length > tier.available_quota) {
            return apiError(
              'INSUFFICIENT_QUOTA',
              `Kuota tiket "${tier.name}" tidak mencukupi (tersisa ${tier.available_quota}).`,
              409,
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
            return apiError(
              'INSUFFICIENT_QUOTA',
              rpcErr
                ? `Gagal mengamankan kuota "${tierName}": ${rpcErr.message}`
                : `Kuota tiket "${tierName}" tidak mencukupi. Silakan muat ulang halaman.`,
              409,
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
          : sanitizePaymentMethod(rawPaymentMethod);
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
          return apiError(
            'ORDER_CREATE_FAILED',
            'Gagal membuat pesanan. Silakan coba kembali.',
            500,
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
          return apiError(
            'TICKET_ISSUE_FAILED',
            'Gagal menerbitkan tiket pesanan. Kuota telah dikembalikan.',
            500,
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
          { status: 201 },
        );
      } catch (err) {
        console.error('[Orders API Error]:', err);
        return apiError(
          'INTERNAL_ERROR',
          'Terjadi kesalahan server saat memproses pesanan.',
          500,
        );
      }
    },
  ),
);
