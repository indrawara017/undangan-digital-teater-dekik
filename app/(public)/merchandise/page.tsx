import { Metadata } from 'next';
import { getGlobalConfig } from '@/lib/config';
import { getCachedActiveMerchandise, getCachedPublicEvents } from '@/lib/public-data';
import { MerchandiseClient } from '@/app/(public)/merchandise/merchandise-client';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Merchandise Resmi — Teater Dekik',
  description:
    'Katalog merchandise, kaos pementasan, buku naskah drama, dan cinderamata resmi Teater Dekik.',
  alternates: { canonical: '/merchandise' },
};

export default async function MerchandisePage() {
  const [products, rawEvents, config] = await Promise.all([
    getCachedActiveMerchandise(),
    getCachedPublicEvents(),
    getGlobalConfig(),
  ]);

  const events = [...rawEvents]
    .sort(
      (a, b) =>
        new Date(b.created_at || b.date || 0).getTime() -
        new Date(a.created_at || a.date || 0).getTime()
    )
    .map((ev) => ({ id: ev.id, title: ev.title, date: ev.date }));

  return <MerchandiseClient products={products} events={events} config={config} />;
}
