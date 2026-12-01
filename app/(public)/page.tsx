import type { Metadata } from 'next';
import { HomeClient } from '@/app/(public)/_components/home-client';
import { getGlobalConfig, getGlobalHistory } from '@/lib/config';
import {
  getCachedActiveMerchandise,
  getCachedEventPosterUrls,
  getCachedHomeSponsors,
  getCachedMembers,
  getCachedPublicEvents,
} from '@/lib/public-data';
import { getReferenceTimestamp } from '@/lib/public-events';
import { getSiteUrl, normalizeSameAsUrls, serializeJsonLd } from '@/lib/site';
import type { MerchandiseItem } from '@/lib/types';

export const revalidate = 60;

export const metadata: Metadata = {
  title: {
    absolute: 'Teater Dekik — SMA Negeri 1 Kraksaan | Bersatu, Bersama dan Terus Berkarya',
  },
  description:
    'Portal resmi Seni Drama Teater Dekik SMA Negeri 1 Kraksaan (berdiri 18 Juli 2010): laboratorium kreatif seni peran, sastra, tata panggung, jadwal pementasan, e-tiket, galeri, dan profil komunitas.',
  alternates: {
    canonical: '/',
  },
};

export default async function HomePage() {
  const [events, config, allMerchandise, members] = await Promise.all([
    getCachedPublicEvents(),
    getGlobalConfig(),
    getCachedActiveMerchandise(),
    getCachedMembers(),
  ]);

  const [timeline, sponsors, posterUrls] = await Promise.all([
    getGlobalHistory(events),
    getCachedHomeSponsors(events),
    getCachedEventPosterUrls(events),
  ]);

  const foundingEntry = timeline.find(
    (item) =>
      item.tag?.toLowerCase().includes('kelahiran') ||
      item.year.includes('2010')
  );
  const numericYears = timeline
    .map((item) => {
      const match = item.year.match(/\b(19|20)\d{2}\b/);
      return match ? Number(match[0]) : NaN;
    })
    .filter((yr) => Number.isFinite(yr) && yr >= 1900 && yr <= 2100);
  const earliestYear = numericYears.length > 0 ? Math.min(...numericYears) : 2010;
  const foundingYear =
    foundingEntry?.year ||
    (earliestYear < 2010 ? earliestYear.toString() : '18 Juli 2010');

  const siteUrl = getSiteUrl();
  const structuredData = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${siteUrl}/#website`,
        url: siteUrl,
        name: 'Teater Dekik',
        alternateName: ['Teater Dekik Studio', 'Teater Dekik SMA Negeri 1 Kraksaan'],
        inLanguage: 'id-ID',
      },
      {
        '@type': 'PerformingGroup',
        '@id': `${siteUrl}/#organization`,
        name: 'Teater Dekik',
        alternateName: 'Teater Dekik SMA Negeri 1 Kraksaan',
        url: siteUrl,
        logo: `${siteUrl}/icon-512.png`,
        foundingDate: '2010-07-18',
        description:
          'Ekstrakurikuler Seni Drama dan laboratorium kreatif Teater Dekik SMA Negeri 1 Kraksaan — mengembangkan seni peran, sastra, tata panggung, riset sosial, serta pelestarian budaya.',
        location: {
          '@type': 'Place',
          name: 'SMA Negeri 1 Kraksaan',
          address: {
            '@type': 'PostalAddress',
            addressLocality: 'Kraksaan',
            addressRegion: 'Jawa Timur',
            addressCountry: 'ID',
          },
        },
        sameAs: normalizeSameAsUrls(config),
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(structuredData) }}
      />
      <HomeClient
        events={events}
        posterUrls={posterUrls}
        config={config}
        sponsors={sponsors}
        sponsorLogos={sponsors.map((s) => s.url)}
        merchandise={allMerchandise.slice(0, 4) as unknown as MerchandiseItem[]}
        timelineEvents={timeline}
        memberCount={members.length}
        foundingYear={foundingYear}
        referenceTime={getReferenceTimestamp()}
      />
    </>
  );
}
