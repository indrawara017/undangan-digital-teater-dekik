'use client';

import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { useRef, useState } from 'react';
import { ChevronLeft, ExternalLink, MessageCircle, Minus, Plus, ShieldCheck, Sparkles } from 'lucide-react';
import { getMerchandiseImageUrl } from '@/lib/assets';
import {
  formatMerchandisePrice,
  getMerchandiseGalleryImages,
  normalizeMerchandiseVariants,
  resolveColorSwatch,
  resolveSelectedVariantImage,
} from '@/lib/merchandise';
import type { GlobalConfig } from '@/lib/config';
import { getProductEventTitle, type MerchandiseProduct } from '../../_components';

export function MerchandiseDetailClient({
  product,
  config,
}: {
  product: MerchandiseProduct;
  config: GlobalConfig;
}) {
  const variantGroups = normalizeMerchandiseVariants(product.variants);
  const images = getMerchandiseGalleryImages(
    product.image_urls,
    product.image_url,
    variantGroups,
  );

  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const group of variantGroups) {
      if (group.options.length > 0) {
        initial[group.name] = group.options[0];
      }
    }
    return initial;
  });

  const [selectedImage, setSelectedImage] = useState(() => {
    const initialOptions: Record<string, string> = {};
    for (const group of variantGroups) {
      if (group.options.length > 0) {
        initialOptions[group.name] = group.options[0];
      }
    }
    const matched = resolveSelectedVariantImage(variantGroups, initialOptions);
    const idx = matched ? images.indexOf(matched) : -1;
    return idx >= 0 ? idx : 0;
  });

  const handleSelectVariantOption = (groupName: string, option: string) => {
    const nextOptions = { ...selectedOptions, [groupName]: option };
    setSelectedOptions(nextOptions);
    const matchedUrl = resolveSelectedVariantImage(variantGroups, nextOptions, groupName);
    if (matchedUrl) {
      const idx = images.indexOf(matchedUrl);
      if (idx >= 0) {
        setSelectedImage(idx);
      }
    }
  };
  const [quantity, setQuantity] = useState(1);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const touchStartXRef = useRef<number | null>(null);
  const totalEstimatedPrice = product.price * quantity;

  const handleGalleryTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.touches[0]?.clientX ?? null;
  };

  const handleGalleryTouchEnd = (e: React.TouchEvent) => {
    if (touchStartXRef.current === null || images.length <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
    const delta = endX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(delta) < 40) return;
    if (delta < 0) {
      setSelectedImage((prev) => (prev + 1) % images.length);
    } else {
      setSelectedImage((prev) => (prev - 1 + images.length) % images.length);
    }
  };

  const trimmedDescription = product.description?.trim() ?? '';
  const shouldCollapseDescription =
    trimmedDescription.length > 160 || trimmedDescription.split('\n').length > 3;

  const eventTitle = getProductEventTitle(product.events);
  const phone = (config.whatsapp || '6281234567890').replace(/\D/g, '').replace(/^0/, '62');

  const selectedVariantLines = variantGroups
    .map((group) => {
      const chosen = selectedOptions[group.name] || group.options[0];
      return chosen ? `• ${group.name}: *${chosen}*` : '';
    })
    .filter(Boolean);

  const message = [
    'Halo Panitia Teater Dekik, saya ingin memesan Official Merchandise:',
    '',
    `• *${product.name}*`,
    `• Kategori: ${product.category}`,
    eventTitle ? `• Terkait: Pementasan "${eventTitle}"` : '',
    ...selectedVariantLines,
    `• Jumlah: *${quantity} pcs*`,
    `• Total Estimasi: *${formatMerchandisePrice(product.price * quantity)}*`,
    '',
    'Nama Pemesan: ',
    'Alamat Pengiriman (Kota/Kec): ',
    '',
    'Mohon konfirmasi ketersediaan stok & nomor rekening untuk pembayarannya. Terima kasih!',
  ]
    .filter(Boolean)
    .join('\n');

  const orderUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;

  return (
    <div className="min-h-dvh max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 sm:pt-28 pb-32 lg:pb-16">
      <Link
        href="/merchandise"
        className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-content-muted hover:text-primary mb-6 sm:mb-8 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <ChevronLeft className="w-4 h-4" />
        Kembali ke katalog
      </Link>

      <div className="grid lg:grid-cols-[minmax(0,560px)_minmax(340px,420px)] justify-center gap-7 sm:gap-8 lg:gap-10">
        <section
          aria-label="Galeri produk"
          className="w-full max-w-md sm:max-w-lg lg:max-w-[560px] mx-auto lg:mx-0 flex flex-col lg:flex-row-reverse lg:items-start gap-3 sm:gap-4"
        >
          <div
            onTouchStart={handleGalleryTouchStart}
            onTouchEnd={handleGalleryTouchEnd}
            className="relative flex-1 w-full aspect-square rounded-sharp overflow-hidden bg-stage-noir border border-stage-noir-line touch-pan-y"
          >
            <OptimizedImage
              src={getMerchandiseImageUrl(images[selectedImage])}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 640px) 100vw, 540px"
              className="object-cover"
            />
            {images.length > 1 && (
              <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 lg:hidden">
                {images.map((_, index) => (
                  <span
                    key={index}
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all ${
                      selectedImage === index ? 'w-5 bg-primary' : 'w-1.5 bg-white/50'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div
              className="flex lg:flex-col gap-2 sm:gap-2.5 overflow-x-auto lg:overflow-y-auto lg:max-h-[460px] pb-1 lg:pb-0 lg:w-20 shrink-0"
              aria-label="Pilih foto produk"
            >
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  onClick={() => setSelectedImage(index)}
                  aria-label={`Tampilkan foto ${index + 1}`}
                  aria-current={selectedImage === index}
                  className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-sharp overflow-hidden shrink-0 border-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                    selectedImage === index
                      ? 'border-primary'
                      : 'border-transparent opacity-70 hover:opacity-100'
                  }`}
                >
                  <OptimizedImage
                    src={getMerchandiseImageUrl(image)}
                    alt=""
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <section className="lg:sticky lg:top-24 lg:self-start">
          <div className="flex flex-wrap items-center gap-2 text-nano sm:text-micro font-mono uppercase tracking-[0.14em]">
            <span className="px-2.5 py-1 border border-stage-noir-line text-content-secondary">
              {product.category}
            </span>
            {eventTitle && (
              <span className="px-2.5 py-1 bg-primary text-primary-foreground font-semibold">
                {eventTitle}
              </span>
            )}
            {product.is_featured && (
              <span className="inline-flex items-center gap-1 text-primary">
                <Sparkles className="w-3.5 h-3.5 fill-primary" />
                Produk Terbaik
              </span>
            )}
          </div>

          <h1 className="font-serif-editorial text-3xl sm:text-4xl font-normal text-content leading-tight mt-4">
            {product.name}
          </h1>
          <p className="text-base sm:text-lg xl:text-xl font-bold text-content font-mono mt-2">
            {formatMerchandisePrice(product.price)}
          </p>

          {trimmedDescription && (
            <div className="border-y border-line py-4 sm:py-5 my-4 sm:my-5">
              <p
                className={`whitespace-pre-line text-xs sm:text-sm text-content-secondary leading-relaxed ${
                  shouldCollapseDescription && !descriptionExpanded ? 'line-clamp-3' : ''
                }`}
              >
                {trimmedDescription}
              </p>
              {shouldCollapseDescription && (
                <button
                  type="button"
                  onClick={() => setDescriptionExpanded((prev) => !prev)}
                  aria-expanded={descriptionExpanded}
                  className="mt-2 inline-flex items-center text-xs font-mono uppercase tracking-wider text-primary hover:underline cursor-pointer"
                >
                  {descriptionExpanded ? 'Lebih sedikit' : 'Selengkapnya'}
                </button>
              )}
            </div>
          )}

          {variantGroups.length > 0 && (
            <div className="space-y-4 mb-4 sm:mb-5">
              {variantGroups.map((group) => {
                const activeValue = selectedOptions[group.name] || group.options[0];
                const isColorGroup = group.name.toLowerCase().includes('warna');
                return (
                  <div key={group.name}>
                    <p className="text-sm font-medium text-content-secondary mb-2.5">
                      Pilih {group.name}:{' '}
                      <span className="text-content font-semibold">{activeValue}</span>
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {group.options.map((option) => {
                        const swatch = isColorGroup ? resolveColorSwatch(option) : null;
                        const linkedPhoto = group.optionImages?.[option];
                        const isSelected = activeValue === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() => handleSelectVariantOption(group.name, option)}
                            aria-pressed={isSelected}
                            className={`inline-flex items-center gap-2 min-w-11 px-3 sm:px-4 py-2 rounded-control text-xs sm:text-sm font-semibold border cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                              isSelected
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'mac-control-surface text-content-secondary hover:border-primary-border'
                            }`}
                          >
                            {linkedPhoto ? (
                              <OptimizedImage
                                src={getMerchandiseImageUrl(linkedPhoto)}
                                alt=""
                                width={20}
                                height={20}
                                sizes="20px"
                                className="w-5 h-5 rounded-xs object-cover shrink-0 border border-black/15"
                              />
                            ) : (
                              swatch && (
                                <span
                                  className="w-3 h-3 rounded-full border border-black/25 shrink-0"
                                  style={{ backgroundColor: swatch }}
                                  aria-hidden="true"
                                />
                              )
                            )}
                            <span>{option}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex items-center justify-between gap-4 border-y border-line py-4 sm:py-5">
            <div>
              <p className="text-sm font-medium text-content">Jumlah pesanan</p>
              <p className="text-xs text-content-subtle mt-1">
                Stok tersedia: {product.stock} pcs
              </p>
            </div>
            <div className="flex items-center gap-2 sm:gap-3 rounded-control mac-control-surface p-1">
              <button
                type="button"
                aria-label="Kurangi jumlah"
                onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                disabled={quantity <= 1}
                className="w-9 h-9 grid place-items-center rounded-compact hover:bg-glass-hover disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-7 text-center text-sm font-bold font-mono">{quantity}</span>
              <button
                type="button"
                aria-label="Tambah jumlah"
                onClick={() => setQuantity((value) => Math.min(product.stock, value + 1))}
                disabled={quantity >= product.stock}
                className="w-9 h-9 grid place-items-center rounded-compact hover:bg-glass-hover disabled:opacity-30 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 sm:mt-5 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-content-muted">Total Estimasi</span>
              <span className="font-mono font-bold text-base text-content tabular-nums">
                {formatMerchandisePrice(totalEstimatedPrice)}
              </span>
            </div>
            {product.stock <= 0 ? (
              <p className="w-full py-3 sm:py-3.5 rounded-control bg-surface-raised border border-line text-content-subtle text-sm font-bold text-center">
                Stok habis
              </p>
            ) : (
              <a
                href={orderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex justify-center items-center gap-2 w-full min-h-11 py-3 sm:py-3.5 rounded-control bg-success-solid hover:opacity-90 text-content text-sm font-bold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-success-border"
              >
                <MessageCircle className="w-5 h-5" />
                Pesan via WhatsApp
                <ExternalLink className="w-4 h-4" />
              </a>
            )}
            <p className="mt-3 text-micro text-content-subtle text-center flex justify-center items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-success shrink-0" />
              Terhubung langsung ke panitia resmi Teater Dekik.
            </p>
          </div>
        </section>
      </div>

      {/* Sticky Bottom WhatsApp Bar on Mobile */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-page/95 backdrop-blur-md px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="max-w-lg mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-content-subtle">Total ({quantity} pcs)</p>
            <p className="text-base font-bold font-mono text-content truncate tabular-nums">
              {formatMerchandisePrice(totalEstimatedPrice)}
            </p>
          </div>
          {product.stock <= 0 ? (
            <span className="min-h-11 inline-flex items-center px-4 rounded-control bg-surface-raised border border-line text-content-subtle text-xs font-semibold shrink-0">
              Stok habis
            </span>
          ) : (
            <a
              href={orderUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Pesan WhatsApp sekarang"
              className="min-h-11 inline-flex items-center justify-center gap-2 px-5 rounded-control bg-success-solid hover:opacity-90 text-content text-xs sm:text-sm font-bold shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              Pesan WhatsApp
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
