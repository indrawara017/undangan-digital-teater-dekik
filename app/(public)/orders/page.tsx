import { redirect } from 'next/navigation';
import type { Metadata } from 'next';
import { getServerDbClient } from '@/lib/supabase-server';
import { OrderLookupForm } from './_components/order-lookup-form';

export const revalidate = 0;

export const metadata: Metadata = {
  title: 'Cek Pesanan & E-Tiket — Teater Dekik',
  description:
    'Cari status pembayaran, unggah bukti transfer, atau tampilkan kode QR E-Tiket Teater Dekik menggunakan nomor pesanan.',
  alternates: { canonical: '/orders' },
};

const SAFE_ORDER_NUMBER_REGEX = /^[A-Z0-9-]{4,40}$/;

export default async function OrdersLookupPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const resolved = await searchParams;
  const rawQuery = typeof resolved.q === 'string' ? resolved.q.trim().toUpperCase() : '';

  let matchedOrderNumber: string | null = null;
  let errorMessage: string | null = null;

  if (rawQuery) {
    if (!SAFE_ORDER_NUMBER_REGEX.test(rawQuery)) {
      errorMessage = 'Format nomor pesanan tidak valid. Gunakan huruf, angka, dan tanda hubung (misalnya ORD-2611-A1B2C3).';
    } else {
      const db = getServerDbClient();
      const { data } = await db
        .from('orders')
        .select('order_number')
        .eq('order_number', rawQuery)
        .maybeSingle();

      if (data?.order_number) {
        matchedOrderNumber = data.order_number;
      } else {
        errorMessage = `Pesanan "${rawQuery}" tidak ditemukan. Periksa kembali nomor pesanan Anda.`;
      }
    }
  }

  if (matchedOrderNumber) {
    redirect(`/orders/${encodeURIComponent(matchedOrderNumber)}`);
  }

  return <OrderLookupForm initialQuery={rawQuery} errorMessage={errorMessage} />;
}
