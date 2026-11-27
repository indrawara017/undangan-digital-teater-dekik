'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, ShoppingBag, Sparkles } from 'lucide-react';
import { getMerchandiseImageUrl } from '@/lib/assets';
import { getMerchandiseImages } from '@/lib/merchandise';
import type { GlobalConfig } from '@/lib/config';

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
  variants: string[] | null;
  event_id: string | null;
  is_featured: boolean;
  events?: { id?: string; title?: string } | Array<{ id?: string; title?: string }> | null;
}

export function getProductEventTitle(eventsData: MerchandiseProduct['events']): string | null {
  return Array.isArray(eventsData) ? eventsData[0]?.title || null : eventsData?.title || null;
}

const CATEGORIES = [
  'Semua',
  'Kaos & Pakaian',
  'Totebag & Tas',
  'Buku & Naskah',
  'Aksesoris & Pin',
  'Paket Bundling',
];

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

  const filteredProducts = products.filter(
    (product) =>
      (selectedCategory === 'Semua' || product.category === selectedCategory) &&
      (selectedEventId === 'all' ||
        (selectedEventId === 'general'
          ? !product.event_id
          : product.event_id === selectedEventId))
  );

  return (
    <div className="min-h-screen">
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
            Cinderamata resmi pementasan, busana panggung, dan buku naskah untuk mendukung karya kami.
          </p>
        </div>
      </section>

      {/* Crisp Paper Catalog */}
      <section className="bg-paper text-paper-ink py-10 sm:py-14 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto">
          <div
            aria-label="Filter merchandise"
            className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-5 mb-10 border-b border-paper-line"
          >
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 md:pb-0">
              {CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-[0.12em] border transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === category
                      ? 'bg-stage-noir text-stage-noir-ink border-stage-noir font-semibold'
                      : 'border-paper-line text-paper-muted hover:text-paper-ink hover:border-paper-ink'
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>

            <label className="flex items-center gap-2 justify-end text-xs font-mono text-paper-muted shrink-0">
              <span className="hidden sm:inline uppercase tracking-wider">Edisi:</span>
              <select
                value={selectedEventId}
                onChange={(event) => setSelectedEventId(event.target.value)}
                className="px-3 py-1.5 bg-paper border border-paper-line text-xs text-paper-ink focus:outline-none focus:border-paper-ink w-full md:w-52"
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

                return (
                  <Link
                    key={product.id}
                    href={`/merchandise/${product.slug}`}
                    className="group flex flex-col justify-between border-b border-paper-line pb-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                  >
                    <div>
                      <div className="relative aspect-square bg-stage-noir overflow-hidden mb-3.5">
                        <img
                          src={getMerchandiseImageUrl(image)}
                          alt={product.name}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        {(product.is_featured || product.stock <= 0) && (
                          <div className="absolute top-2.5 left-2.5 right-2.5 flex justify-between pointer-events-none">
                            {product.is_featured ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-nano font-mono uppercase font-bold bg-primary text-primary-foreground">
                                <Sparkles className="w-2.5 h-2.5 fill-primary-foreground" />
                                Unggulan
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
                      <h2 className="text-sm sm:text-base font-semibold text-paper-ink group-hover:text-cobalt line-clamp-1 transition-colors">
                        {product.name}
                      </h2>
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
