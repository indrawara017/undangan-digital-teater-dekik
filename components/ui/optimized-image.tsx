'use client';

import Image, { type ImageProps } from 'next/image';

/**
 * Placeholder blur ringan (SVG gelap lembut) untuk mencegah layout shift
 * saat gambar galeri dan direktori anggota dimuat secara lazy.
 */
export const IMAGE_BLUR_DATA_URL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSIxNiIgaGVpZ2h0PSIxNiIgdmlld0JveD0iMCAwIDE2IDE2Ij48cmVjdCB3aWR0aD0iMTYiIGhlaWdodD0iMTYiIGZpbGw9IiMxODE4MWIiLz48L3N2Zz4=';

/**
 * Mengecek apakah URL gambar aman dioptimasi oleh Next.js Image Optimization
 * sesuai konfigurasi `images.remotePatterns` di `next.config.ts`.
 */
export function isOptimizableImageSrc(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('/') && !src.startsWith('//')) return true;
  try {
    const parsed = new URL(src);
    return (
      parsed.protocol === 'https:' &&
      parsed.hostname.endsWith('.supabase.co') &&
      parsed.pathname.startsWith('/storage/v1/object/public/')
    );
  } catch {
    return false;
  }
}

export interface OptimizedImageProps extends Omit<ImageProps, 'src'> {
  src: string;
  withBlur?: boolean;
}

export function OptimizedImage({
  src,
  alt,
  withBlur = false,
  unoptimized,
  placeholder,
  blurDataURL,
  ...props
}: OptimizedImageProps) {
  const canOptimize = isOptimizableImageSrc(src);
  const resolvedUnoptimized = unoptimized ?? !canOptimize;
  const resolvedPlaceholder = placeholder ?? (withBlur ? 'blur' : undefined);
  const resolvedBlur =
    resolvedPlaceholder === 'blur' ? blurDataURL ?? IMAGE_BLUR_DATA_URL : undefined;

  return (
    <Image
      src={src}
      alt={alt}
      unoptimized={resolvedUnoptimized}
      placeholder={resolvedPlaceholder}
      blurDataURL={resolvedBlur}
      {...props}
    />
  );
}
