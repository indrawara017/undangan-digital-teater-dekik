import { GaleriClient } from '@/app/(public)/galeri/galeri-client';
import { getCachedGalleries } from '@/lib/public-data';

export const revalidate = 60;

export const metadata = {
  title: 'Galeri Dokumentasi — Teater Dekik',
  description: 'Galeri dokumentasi pementasan dan kegiatan panggung Teater Dekik.',
  alternates: { canonical: '/galeri' },
};

export default async function GaleriPage() {
  const galleries = await getCachedGalleries();

  return <GaleriClient galleries={galleries} />;
}
