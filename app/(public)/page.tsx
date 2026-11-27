import { HomeClient } from '@/app/(public)/_components/home-client';
import { getGlobalConfig, getGlobalHistory } from '@/lib/config';
import {
  getCachedActiveMerchandise,
  getCachedHomeSponsors,
  getCachedMembers,
  getCachedPublicEvents,
} from '@/lib/public-data';
import { getReferenceTimestamp } from '@/lib/public-events';
import type { MerchandiseItem } from '@/lib/types';

export const revalidate = 60;

export const metadata = {
  title: 'Teater Dekik',
  description:
    'Teater Dekik. Lihat jadwal pementasan, beli tiket online, dan kenali lebih dekat komunitas teater kami.',
};

export default async function HomePage() {
  const [events, config, allMerchandise, members] = await Promise.all([
    getCachedPublicEvents(),
    getGlobalConfig(),
    getCachedActiveMerchandise(),
    getCachedMembers(),
  ]);

  const [timeline, sponsors] = await Promise.all([
    getGlobalHistory(events),
    getCachedHomeSponsors(events),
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

  return (
    <HomeClient
      events={events}
      config={config}
      sponsors={sponsors}
      sponsorLogos={sponsors.map((s) => s.url)}
      merchandise={allMerchandise.slice(0, 4) as unknown as MerchandiseItem[]}
      memberCount={members.length}
      foundingYear={foundingYear}
      referenceTime={getReferenceTimestamp()}
    />
  );
}
