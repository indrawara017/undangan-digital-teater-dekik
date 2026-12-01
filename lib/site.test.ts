import { afterEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  getGoogleSiteVerification,
  getSiteUrl,
  normalizeSameAsUrls,
  serializeJsonLd,
} from './site';
import manifest from '@/app/manifest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => ({
      select: () => {
        if (table === 'events') {
          return Promise.resolve({
            data: [
              {
                title: 'Lakon Senja',
                slug: 'lakon-senja',
                date: '2026-12-01',
                created_at: '2026-11-01T00:00:00Z',
              },
            ],
          });
        }
        return {
          eq: () =>
            Promise.resolve({
              data: [
                {
                  slug: 'kaos-dekik',
                  created_at: '2026-11-02T00:00:00Z',
                },
              ],
            }),
        };
      },
    }),
  },
}));

const originalSiteUrl = process.env.SITE_URL;
const originalPublicSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;
const originalGoogleVerification = process.env.GOOGLE_SITE_VERIFICATION;
const originalPublicGoogleVerification = process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.SITE_URL;
  } else {
    process.env.SITE_URL = originalSiteUrl;
  }

  if (originalPublicSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalPublicSiteUrl;
  }

  if (originalGoogleVerification === undefined) {
    delete process.env.GOOGLE_SITE_VERIFICATION;
  } else {
    process.env.GOOGLE_SITE_VERIFICATION = originalGoogleVerification;
  }

  if (originalPublicGoogleVerification === undefined) {
    delete process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
  } else {
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = originalPublicGoogleVerification;
  }
});

describe('SEO & domain helpers (teaterdekik.studio)', () => {
  it('defaults site URL to https://teaterdekik.studio and supports SITE_URL or NEXT_PUBLIC_SITE_URL', () => {
    delete process.env.SITE_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl()).toBe('https://teaterdekik.studio');

    process.env.NEXT_PUBLIC_SITE_URL = 'https://teaterdekik.studio/';
    expect(getSiteUrl()).toBe('https://teaterdekik.studio');

    process.env.SITE_URL = 'https://staging.teaterdekik.studio/';
    expect(getSiteUrl()).toBe('https://staging.teaterdekik.studio');
  });

  it('reads Google verification token from server env first and falls back cleanly', () => {
    delete process.env.GOOGLE_SITE_VERIFICATION;
    delete process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
    expect(getGoogleSiteVerification()).toBeUndefined();

    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION = 'public-token';
    expect(getGoogleSiteVerification()).toBe('public-token');

    process.env.GOOGLE_SITE_VERIFICATION = 'server-token';
    expect(getGoogleSiteVerification()).toBe('server-token');

    process.env.GOOGLE_SITE_VERIFICATION = 'google-site-verification=prefixed-token';
    expect(getGoogleSiteVerification()).toBe('prefixed-token');
  });

  it('normalizes social URLs and escapes JSON-LD safely', () => {
    expect(
      normalizeSameAsUrls({
        instagram: '@teaterdekik',
        youtube: 'teaterdekik',
        tiktok: 'https://www.tiktok.com/@teaterdekik',
      })
    ).toEqual([
      'https://www.instagram.com/teaterdekik',
      'https://www.youtube.com/@teaterdekik',
      'https://www.tiktok.com/@teaterdekik',
    ]);

    expect(serializeJsonLd({ name: '</script><script>' })).toBe(
      '{"name":"\\u003c/script>\\u003cscript>"}'
    );
  });

  it('generates robots.txt pointing to teaterdekik.studio and protecting private routes', () => {
    delete process.env.SITE_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const result = robots();
    expect(result.host).toBe('https://teaterdekik.studio');
    expect(result.sitemap).toBe('https://teaterdekik.studio/sitemap.xml');
    expect(result.rules).toEqual([
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/login', '/register', '/undangan/'],
      },
    ]);
  });

  it('generates sitemap.xml entries under https://teaterdekik.studio', async () => {
    delete process.env.SITE_URL;
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain('https://teaterdekik.studio/');
    expect(urls).toContain('https://teaterdekik.studio/events');
    expect(urls).toContain('https://teaterdekik.studio/events/lakon-senja');
    expect(urls).toContain('https://teaterdekik.studio/merchandise/kaos-dekik');
  });

  it('provides Google Search-compliant square favicon and PNG icon assets aligned with manifest.ts', () => {
    const readPngDimensions = (relPath: string) => {
      const buf = fs.readFileSync(path.join(process.cwd(), relPath));
      return {
        width: buf.readUInt32BE(16),
        height: buf.readUInt32BE(20),
      };
    };

    expect(fs.existsSync(path.join(process.cwd(), 'public/favicon.ico'))).toBe(true);
    expect(fs.existsSync(path.join(process.cwd(), 'app/favicon.ico'))).toBe(false);

    for (const size of [48, 96, 192]) {
      const dims = readPngDimensions(`public/icon-${size}.png`);
      expect(dims).toEqual({ width: size, height: size });
      expect(dims.width % 48).toBe(0);
    }

    expect(readPngDimensions('public/icon-512.png')).toEqual({
      width: 512,
      height: 512,
    });

    expect(readPngDimensions('public/apple-icon.png')).toEqual({
      width: 180,
      height: 180,
    });

    const manifestData = manifest();
    expect(manifestData.icons).toEqual([
      { src: '/icon-48.png', sizes: '48x48', type: 'image/png' },
      { src: '/icon-96.png', sizes: '96x96', type: 'image/png' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ]);
  });
});
