import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { MerchandiseDetailClient } from './merchandise-detail-client';
import { getMerchandiseImageUrl } from '@/lib/assets';
import { getGlobalConfig } from '@/lib/config';
import { findMerchandiseBySlug } from '@/lib/events-server';
import { getSiteUrl, serializeJsonLd } from '@/lib/site';

export const revalidate = 60;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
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
  const canonicalPath = `/merchandise/${product.slug || slug}`;

  return {
    title,
    description,
    alternates: { canonical: canonicalPath },
    openGraph: {
      title,
      description,
      url: canonicalPath,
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

  const siteUrl = getSiteUrl();
  const primaryImage = product.image_urls?.[0] || product.image_url;
  const imageUrl = primaryImage ? getMerchandiseImageUrl(primaryImage) : `${siteUrl}/logo.png`;
  const productUrl = `${siteUrl}/merchandise/${product.slug || slug}`;

  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description:
      product.description || `Pesan ${product.name} resmi dari koleksi merchandise Teater Dekik.`,
    image: [imageUrl],
    brand: {
      '@type': 'Brand',
      name: 'Teater Dekik',
    },
    offers: {
      '@type': 'Offer',
      url: productUrl,
      priceCurrency: 'IDR',
      price: product.price,
      availability:
        (product.stock ?? 0) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(productJsonLd) }}
      />
      <MerchandiseDetailClient product={product} config={config} />
    </>
  );
}
