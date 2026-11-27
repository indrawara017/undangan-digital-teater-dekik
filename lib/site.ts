import type { GlobalConfig } from '@/lib/config';

export const DEFAULT_SITE_URL = 'https://teaterdekik.studio';

/**
 * Mengembalikan URL kanonis situs (tanpa garis miring di akhir).
 * Prioritas: NEXT_PUBLIC_SITE_URL jika diset non-kosong, fallback ke https://teaterdekik.studio.
 */
export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!configured) return DEFAULT_SITE_URL;
  return configured.replace(/\/+$/, '');
}

/**
 * Mengonversi payload JSON-LD ke string JSON yang aman disisipkan ke tag script.
 */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

/**
 * Mengumpulkan tautan profil media sosial resmi dari GlobalConfig untuk properti Schema.org `sameAs`.
 */
export function normalizeSameAsUrls(config?: Partial<GlobalConfig> | null): string[] {
  if (!config) return [];
  const urls: string[] = [];

  const ig = config.instagram?.trim();
  if (ig) {
    urls.push(
      ig.startsWith('http') ? ig : `https://www.instagram.com/${ig.replace(/^@/, '')}`
    );
  }

  const yt = config.youtube?.trim();
  if (yt) {
    urls.push(yt.startsWith('http') ? yt : `https://www.youtube.com/@${yt.replace(/^@/, '')}`);
  }

  const tt = config.tiktok?.trim();
  if (tt) {
    urls.push(
      tt.startsWith('http') ? tt : `https://www.tiktok.com/@${tt.replace(/^@/, '')}`
    );
  }

  return urls;
}
