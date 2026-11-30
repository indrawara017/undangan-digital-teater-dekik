import { notFound, redirect } from 'next/navigation';
import { CheckoutClient } from '@/app/(public)/events/[slug]/checkout/checkout-client';
import { getGlobalConfig } from '@/lib/config';
import { findActiveTiersByEventId, findEventBySlug } from '@/lib/events-server';
import { getReferenceTimestamp, isPublicEventUpcoming } from '@/lib/public-events';

export const revalidate = 0;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await findEventBySlug(slug);
  if (!event) {
    return {
      title: 'Pementasan Tidak Ditemukan — Teater Dekik',
      robots: { index: false, follow: false },
    };
  }
  return {
    title: `Pesan Tiket ${event.title} — Teater Dekik`,
    description: `Pilih kategori dan lengkapi data pemesanan tiket pementasan ${event.title}.`,
    robots: { index: false, follow: false },
  };
}

export default async function CheckoutPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await findEventBySlug(slug);
  if (!event) notFound();

  const now = getReferenceTimestamp();
  if (!isPublicEventUpcoming(event, now)) {
    redirect(`/events/${slug}`);
  }

  const [tiers, config] = await Promise.all([
    findActiveTiersByEventId(event.id),
    getGlobalConfig().catch(() => undefined),
  ]);
  const totalQuota = tiers.reduce((sum, tier) => sum + (tier.available_quota || 0), 0);

  if (tiers.length === 0 || totalQuota <= 0) {
    redirect(`/events/${slug}`);
  }

  return <CheckoutClient event={event} tiers={tiers} config={config} />;
}
