import { notFound } from 'next/navigation';
import { MerchandiseDetailClient } from './merchandise-detail-client';
import { getMerchandiseImageUrl } from '@/lib/assets';
import { getGlobalConfig } from '@/lib/config';
import { findMerchandiseBySlug } from '@/lib/events-server';

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await findMerchandiseBySlug(slug);
  if (!product) {
    return { title: 'Merchandise Tidak Ditemukan — Teater Dekik' };
  }

  const title = `${product.name} — Merchandise Teater Dekik`;
  const description =
    product.description || `Pesan ${product.name} resmi dari koleksi merchandise Teater Dekik.`;
  const primaryImage = product.image_urls?.[0] || product.image_url;
  const ogImage = primaryImage ? getMerchandiseImageUrl(primaryImage) : undefined;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
  };
}

export default async function MerchandiseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, config] = await Promise.all([
    findMerchandiseBySlug(slug),
    getGlobalConfig(),
  ]);

  if (!product) {
    notFound();
  }

  return <MerchandiseDetailClient product={product} config={config} />;
}
