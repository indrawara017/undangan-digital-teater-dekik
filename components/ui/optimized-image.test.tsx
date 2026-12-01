import { describe, expect, it } from 'vitest';
import { IMAGE_BLUR_DATA_URL, isOptimizableImageSrc } from './optimized-image';

describe('OptimizedImage helpers', () => {
  it('mengizinkan path lokal dan bucket publik Supabase untuk optimasi Next Image', () => {
    expect(isOptimizableImageSrc('/images/logo.png')).toBe(true);
    expect(
      isOptimizableImageSrc(
        'https://abcdef.supabase.co/storage/v1/object/public/assets/ev-1/design.jpg',
      ),
    ).toBe(true);
  });

  it('menandai URL eksternal non-Supabase atau protokol blob/data sebagai unoptimized agar aman saat runtime', () => {
    expect(isOptimizableImageSrc('https://images.unsplash.com/photo-123')).toBe(false);
    expect(isOptimizableImageSrc('blob:http://localhost:3000/abc')).toBe(false);
    expect(isOptimizableImageSrc('//cdn.example.com/a.jpg')).toBe(false);
    expect(isOptimizableImageSrc('')).toBe(false);
    expect(IMAGE_BLUR_DATA_URL.startsWith('data:image/svg+xml;base64,')).toBe(true);
  });
});
