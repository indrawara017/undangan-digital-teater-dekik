'use client';

import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { useState } from 'react';
import { ArrowRight, ShoppingBag, Sparkles } from 'lucide-react';
import { getMerchandiseImageUrl } from '@/lib/assets';
import {
  formatVariantSummary,
  getMerchandiseImages,
  resolveMerchandiseCategories,
  sortMerchandiseProducts,
  type MerchandiseSortMode,
} from '@/lib/merchandise';
import type { GlobalConfig } from '@/lib/config';
import type { MerchandiseVariant } from '@/lib/types';

export interface MerchandiseProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  stock: number;
  category: string;
  image_url: string | null;
  image_urls?: string[] | null;
  variants: Array<string | MerchandiseVariant> | null;
  event_id: string | null;
  is_featured: boolean;
  sort_order?: number | null;
  created_at?: string | null;
  events?: { id?: string; title?: string } | Array<{ id?: string; title?: string }> | null;
}

export function getProductEventTitle(eventsData: MerchandiseProduct['events']): string | null {
  return Array.isArray(eventsData) ? eventsData[0]?.title || null : eventsData?.title || null;
}

const formatRupiah = (value: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(value);

export function MerchandiseClient({
  products,
  events,
}: {
  products: MerchandiseProduct[];
  events: Array<{ id: string; title: string }>;
  config: GlobalConfig;
}) {
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedEventId, setSelectedEventId] = useState('all');
  const [sortMode, setSortMode] = useState<MerchandiseSortMode>('featured');

  const categories = ['Semua', ...resolveMerchandiseCategories(products)];

  const bestProducts = sortMerchandiseProducts(
    products.filter((product) => product.is_featured),
    'featured',
  );

  const filteredProducts = sortMerchandiseProducts(
    products.filter(
      (product) =>
        (selectedCategory === 'Semua' || product.category === selectedCategory) &&
        (selectedEventId === 'all' ||
          (selectedEventId === 'general'
            ? !product.event_id
            : product.event_id === selectedEventId)),
    ),
    sortMode,
  );

  const showBestShowcase =
    selectedCategory === 'Semua' && selectedEventId === 'all' && bestProducts.length > 0;

  return (
    <div className="min-h-screen overflow-x-hidden">
      {/* Dark Anchor Header */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-12 sm:pb-16 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-6xl mx-auto">
          <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-3">
            Koleksi Resmi
          </p>
          <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
            Merchandise{' '}
            <span className="font-serif-editorial italic font-normal lowercase">
              Teater Dekik
            </span>
          </h1>
          <p className="text-stage-noir-muted text-sm sm:text-base mt-4 max-w-xl leading-relaxed">
            Cinderamata resmi pementasan, busana panggung, aksesoris, dan buku naskah untuk mendukung karya kami.
          </p>
        </div>
      </section>

      {/* Crisp Paper Catalog */}
      <section className="bg-paper text-paper-ink py-10 sm:py-14 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          {showBestShowcase && (
            <div aria-label="Produk Terbaik" className="mb-12">
              <div className="flex items-center justify-between gap-4 border-b border-paper-line pb-3 mb-6">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cobalt fill-cobalt" />
                  <h2 className="text-xs font-mono uppercase tracking-[0.2em] text-paper-ink font-semibold">
                    Produk Terbaik
                  </h2>
                </div>
                <span className="text-nano font-mono uppercase tracking-[0.14em] text-paper-muted">
                  {bestProducts.length} Pilihan
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {bestProducts.slice(0, 3).map((product) => {
                  const image = getMerchandiseImages(product.image_urls, product.image_url)[0];
                  const eventTitle = getProductEventTitle(product.events);
                  const variantSummary = formatVariantSummary(product.variants);

                  return (
                    <Link
                      key={`best-${product.id}`}
                      href={`/merchandise/${product.slug}`}
                      className="group flex flex-col justify-between border border-paper-line p-4 hover:border-paper-ink transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                    >
                      <div>
                        <div className="relative aspect-square bg-stage-noir overflow-hidden mb-4">
                          <OptimizedImage
                            src={getMerchandiseImageUrl(image)}
                            alt={product.name}
                            fill
                            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between pointer-events-none">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-nano font-mono uppercase font-bold bg-primary text-primary-foreground">
                              <Sparkles className="w-2.5 h-2.5 fill-primary-foreground" />
                              Produk Terbaik
                            </span>
                            {product.stock <= 0 && (
                              <span className="px-2 py-0.5 text-nano font-mono uppercase font-bold bg-stage-noir text-stage-noir-ink">
                                Habis
                              </span>
                            )}
                          </div>
                        </div>

                        <p className="text-nano font-mono uppercase tracking-[0.14em] text-paper-muted truncate mb-1">
                          {product.category}
                          {eventTitle && <span className="text-cobalt"> · {eventTitle}</span>}
                        </p>
                        <h3 className="font-serif-editorial text-xl text-paper-ink group-hover:text-cobalt line-clamp-1 transition-colors">
                          {product.name}
                        </h3>
                        {variantSummary && (
                          <p className="text-[11px] font-mono text-paper-muted mt-1">
                            {variantSummary}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 pt-3 border-t border-paper-line flex items-center justify-between gap-2">
                        <span className="text-sm font-bold text-paper-ink font-mono">
                          {formatRupiah(product.price)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-cobalt">
                          Lihat
                          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          <div
            aria-label="Filter merchandise"
            className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-5 mb-10 border-b border-paper-line"
          >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 lg:pb-0 min-w-0 max-w-full">
              {categories.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-[0.12em] border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    selectedCategory === category
                      ? 'bg-stage-noir text-stage-noir-ink border-stage-noir font-semibold'
                      : 'border-paper-line text-paper-muted hover:text-paper-ink hover:border-paper-ink'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2.5 w-full lg:w-auto shrink-0">
              <label className="flex items-center gap-2 text-xs font-mono text-paper-muted min-w-0">
                <span className="hidden sm:inline uppercase tracking-wider shrink-0">Edisi:</span>
                <select
                  aria-label="Filter edisi pementasan"
                  value={selectedEventId}
                  onChange={(event) => setSelectedEventId(event.target.value)}
                  className="px-2.5 sm:px-3 py-1.5 bg-paper border border-paper-line text-xs text-paper-ink focus:outline-none focus:border-paper-ink w-full sm:w-48 min-w-0"
                >
                  <option value="all">Semua Koleksi</option>
                  <option value="general">Koleksi Umum Dekik</option>
                  {events.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex items-center gap-2 text-xs font-mono text-paper-muted min-w-0">
                <span className="hidden sm:inline uppercase tracking-wider shrink-0">Urut:</span>
                <select
                  aria-label="Urutkan produk"
                  value={sortMode}
                  onChange={(event) => setSortMode(event.target.value as MerchandiseSortMode)}
                  className="px-2.5 sm:px-3 py-1.5 bg-paper border border-paper-line text-xs text-paper-ink focus:outline-none focus:border-paper-ink w-full sm:w-40 min-w-0"
                >
                  <option value="featured">Produk Terbaik</option>
                  <option value="newest">Terbaru</option>
                  <option value="price-asc">Harga Terendah</option>
                  <option value="price-desc">Harga Tertinggi</option>
                </select>
              </label>
            </div>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="py-20 text-center border-y border-paper-line">
              <ShoppingBag className="w-8 h-8 text-paper-muted mx-auto mb-3" />
              <p className="text-sm text-paper-muted">Belum ada produk pada pilihan ini.</p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Semua');
                  setSelectedEventId('all');
                }}
                className="text-xs font-mono uppercase tracking-wider text-cobalt hover:underline mt-3 cursor-pointer"
              >
                Tampilkan semua koleksi
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-8 sm:gap-x-7 sm:gap-y-12">
              {filteredProducts.map((product) => {
                const image = getMerchandiseImages(product.image_urls, product.image_url)[0];
                const eventTitle = getProductEventTitle(product.events);
                const variantSummary = formatVariantSummary(product.variants);

                return (
                  <Link
                    key={product.id}
                    href={`/merchandise/${product.slug}`}
                    className="group min-w-0 flex flex-col justify-between border-b border-paper-line pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                  >
                    <div>
                      <div className="relative aspect-square bg-stage-noir overflow-hidden mb-3.5">
                        <OptimizedImage
                          src={getMerchandiseImageUrl(image)}
                          alt={product.name}
                          fill
                          sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {(product.is_featured || product.stock <= 0) && (
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between pointer-events-none">
                            {product.is_featured ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-nano font-mono uppercase font-bold bg-primary text-primary-foreground">
                                <Sparkles className="w-2.5 h-2.5 fill-primary-foreground" />
                                Terbaik
                              </span>
                            ) : (
                              <span />
                            )}
                            {product.stock <= 0 && (
                              <span className="px-2 py-0.5 text-nano font-mono uppercase font-bold bg-stage-noir text-stage-noir-ink">
                                Habis
                              </span>
                            )}
                          </div>
                        )}
                      </div>

                      <p className="text-nano font-mono uppercase tracking-[0.14em] text-paper-muted truncate mb-1">
                        {product.category}
                        {eventTitle && (
                          <span className="text-cobalt"> · {eventTitle}</span>
                        )}
                      </p>
                      <h3 className="text-sm sm:text-base font-semibold text-paper-ink group-hover:text-cobalt line-clamp-1 transition-colors">
                        {product.name}
                      </h3>
                      {variantSummary && (
                        <p className="text-[11px] font-mono text-paper-muted mt-0.5 truncate">
                          {variantSummary}
                        </p>
                      )}
                    </div>

                    <div className="mt-3 pt-2.5 flex items-center justify-between gap-2">
                      <span className="text-xs sm:text-sm font-bold text-paper-ink font-mono">
                        {formatRupiah(product.price)}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 text-paper-muted group-hover:text-cobalt group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
