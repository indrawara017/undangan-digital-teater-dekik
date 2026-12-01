'use client';

import { useState } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { X, ChevronLeft, ChevronRight, ImageIcon } from 'lucide-react';
import { formatEventMonthYearId } from '@/lib/public-events';

interface GaleriClientProps {
  galleries: {
    eventTitle: string;
    eventDate: string;
    images: string[];
  }[];
}

function formatDate(dateStr: string) {
  return formatEventMonthYearId(dateStr);
}

export function GaleriClient({ galleries }: GaleriClientProps) {
  const [lightbox, setLightbox] = useState<{ images: string[]; index: number } | null>(null);

  const openLightbox = (images: string[], index: number) => {
    setLightbox({ images, index });
  };

  const closeLightbox = () => setLightbox(null);

  const nextImage = () => {
    if (!lightbox) return;
    setLightbox({
      ...lightbox,
      index: (lightbox.index + 1) % lightbox.images.length,
    });
  };

  const prevImage = () => {
    if (!lightbox) return;
    setLightbox({
      ...lightbox,
      index: (lightbox.index - 1 + lightbox.images.length) % lightbox.images.length,
    });
  };

  return (
    <div className="min-h-screen">
      {/* Dark Season Gallery Header */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-12 sm:pb-16 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-6xl mx-auto">
          <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-3">
            Dokumentasi Pementasan
          </p>
          <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
            Galeri{' '}
            <span className="font-serif-editorial italic font-normal lowercase">
              pementasan
            </span>
          </h1>
          <p className="text-sm sm:text-base text-stage-noir-muted max-w-xl mt-4 leading-relaxed">
            Rekam jejak visual pertunjukan, latihan, dan momentum di balik layar panggung Teater Dekik.
          </p>
        </div>
      </section>

      {galleries.length === 0 ? (
        <section className="bg-paper text-paper-ink py-24 px-4 sm:px-8">
          <div className="max-w-3xl mx-auto text-center border-y border-paper-line py-16">
            <ImageIcon className="w-8 h-8 text-paper-muted mx-auto mb-3" />
            <p className="text-paper-muted text-sm">Belum ada dokumentasi yang dipublikasikan.</p>
          </div>
        </section>
      ) : (
        <div className="divide-y divide-paper-line">
          {galleries.map((gallery, gIdx) => {
            const isAlternating = gIdx % 2 === 1;
            return (
              <section
                key={gIdx}
                className="grid grid-cols-1 lg:grid-cols-12"
              >
                {/* Sticky Left Production Anchor (Silo Archive Motif) */}
                <div
                  className={`lg:col-span-4 ${
                    isAlternating
                      ? 'bg-stage-burgundy text-stage-sand'
                      : 'bg-stage-noir text-stage-noir-ink'
                  }`}
                >
                  <div className="lg:sticky lg:top-16 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-4">
                    <div>
                      {gallery.eventDate && (
                        <p className="text-micro font-mono uppercase tracking-[0.22em] opacity-75 mb-2">
                          {formatDate(gallery.eventDate)}
                        </p>
                      )}
                      <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal leading-tight">
                        {gallery.eventTitle}
                      </h2>
                    </div>
                    <p className="text-micro font-mono uppercase tracking-[0.18em] opacity-65">
                      {gallery.images.length} dokumentasi
                    </p>
                  </div>
                </div>

                {/* Right Editorial Grid */}
                <div
                  className={`lg:col-span-8 p-6 sm:p-10 lg:p-12 ${
                    isAlternating
                      ? 'bg-stage-sand text-paper-ink'
                      : 'bg-paper text-paper-ink'
                  }`}
                >
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                    {gallery.images.map((img, imgIdx) => (
                      <button
                        key={imgIdx}
                        type="button"
                        aria-label={`Perbesar foto ${imgIdx + 1} dari ${gallery.eventTitle}`}
                        onClick={() => openLightbox(gallery.images, imgIdx)}
                        className="relative aspect-square overflow-hidden cursor-zoom-in bg-stage-noir group focus:outline-none focus-visible:ring-2 focus-visible:ring-cobalt"
                      >
                        <OptimizedImage
                          src={img}
                          alt={`${gallery.eventTitle} foto ${imgIdx + 1}`}
                          fill
                          withBlur
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[200] bg-backdrop backdrop-blur-xl flex items-center justify-center"
          onClick={closeLightbox}
        >
          <button
            type="button"
            aria-label="Tutup galeri"
            onClick={closeLightbox}
            className="absolute top-4 right-4 z-10 p-2 bg-stage-noir text-stage-noir-ink border border-stage-noir-line hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {lightbox.images.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Foto sebelumnya"
                onClick={(e) => {
                  e.stopPropagation();
                  prevImage();
                }}
                className="absolute left-4 z-10 p-2 bg-stage-noir text-stage-noir-ink border border-stage-noir-line hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                aria-label="Foto berikutnya"
                onClick={(e) => {
                  e.stopPropagation();
                  nextImage();
                }}
                className="absolute right-4 z-10 p-2 bg-stage-noir text-stage-noir-ink border border-stage-noir-line hover:bg-paper hover:text-paper-ink transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="relative w-full max-w-4xl max-h-[85vh] mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            <OptimizedImage
              src={lightbox.images[lightbox.index]}
              alt="Gallery image"
              width={1200}
              height={800}
              sizes="(max-width: 1024px) 95vw, 900px"
              className="w-full h-auto max-h-[85vh] object-contain border border-stage-noir-line"
            />
            <p className="text-center text-stage-noir-muted text-xs font-mono mt-3">
              {lightbox.index + 1} / {lightbox.images.length}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
