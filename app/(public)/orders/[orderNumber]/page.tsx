import { notFound } from 'next/navigation';
import type { OrderItem, TicketItem } from '@/lib/types';
import { OrderStatusClient } from './_components';
import { getGlobalConfig } from '@/lib/config';
import { getQrSecret, signTicketPayload } from '@/lib/ticket-crypto';
import { getServerDbClient } from '@/lib/supabase-server';

export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const { orderNumber } = await params;
  return {
    title: `Status Pesanan ${orderNumber} — Teater Dekik`,
    robots: { index: false, follow: false },
  };
}

export default async function OrderStatusPage({ params }: { params: Promise<{ orderNumber: string }> }) {
  const { orderNumber } = await params;

  const config = await getGlobalConfig();

  const db = getServerDbClient();

  const { data: order, error } = await db
    .from('orders')
    .select(
      'id, order_number, event_id, buyer_name, buyer_email, buyer_phone, total_amount, payment_method, payment_status, payment_proof_url, expires_at, paid_at, rejected_reason, created_at, events(title, date, location)',
    )
    .eq('order_number', orderNumber)
    .single();

  if (error || !order) notFound();

  const { data: tickets } = await db
    .from('tickets')
    .select(
      'id, order_id, ticket_tier_id, ticket_code, qr_code_hash, attendee_name, is_checked_in, checked_in_at, created_at, ticket_tiers(name, price)',
    )
    .eq('order_id', order.id);

  let secret: string | null = null;
  try {
    secret = getQrSecret();
  } catch (err) {
    console.error('[OrderStatusPage] QR secret unavailable:', err);
  }

  const enrichedTickets = (tickets || []).map((ticket) => {
    if (!secret) return ticket;
    try {
      const signedQrToken = signTicketPayload(
        {
          v: 1,
          t: 'pub',
          id: ticket.id,
          c: ticket.ticket_code,
          e: order.event_id,
        },
        secret
      );
      return { ...ticket, signed_qr_token: signedQrToken };
    } catch {
      return ticket;
    }
  });

  return (
    <OrderStatusClient
      order={order as unknown as OrderItem}
      tickets={enrichedTickets as unknown as TicketItem[]}
      config={config}
    />
  );
}
