import { afterEach, describe, expect, it, vi } from 'vitest';
import { getSiteUrl, normalizeSameAsUrls, serializeJsonLd } from './site';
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

const originalSiteUrl = process.env.NEXT_PUBLIC_SITE_URL;

afterEach(() => {
  if (originalSiteUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SITE_URL;
  } else {
    process.env.NEXT_PUBLIC_SITE_URL = originalSiteUrl;
  }
});

describe('SEO & domain helpers (teaterdekik.studio)', () => {
  it('defaults site URL to https://teaterdekik.studio and strips trailing slashes', () => {
    delete process.env.NEXT_PUBLIC_SITE_URL;
    expect(getSiteUrl()).toBe('https://teaterdekik.studio');

    process.env.NEXT_PUBLIC_SITE_URL = 'https://teaterdekik.studio/';
    expect(getSiteUrl()).toBe('https://teaterdekik.studio');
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
    delete process.env.NEXT_PUBLIC_SITE_URL;
    const entries = await sitemap();
    const urls = entries.map((entry) => entry.url);

    expect(urls).toContain('https://teaterdekik.studio/');
    expect(urls).toContain('https://teaterdekik.studio/events');
    expect(urls).toContain('https://teaterdekik.studio/events/lakon-senja');
    expect(urls).toContain('https://teaterdekik.studio/merchandise/kaos-dekik');
  });
});
