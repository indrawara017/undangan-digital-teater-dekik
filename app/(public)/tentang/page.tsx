import { TentangClient } from './_components';
import { getGlobalHistory } from '@/lib/config';
import {
  getCachedEventPosterUrls,
  getCachedPublicEvents,
  getPublicMembersDirectory,
} from '@/lib/public-data';

export const revalidate = 60;

export const metadata = {
  title: 'Tentang Kami — Teater Dekik',
  description:
    'Teater Dekik SMA Negeri 1 Kraksaan sejak 18 Juli 2010: semboyan Bersatu, Bersama dan Terus Berkarya, visi & misi, ruang latihan, kegiatan utama, babak perjalanan, serta keturunan anggota.',
  alternates: { canonical: '/tentang' },
};

export default async function TentangPage() {
  const [events, members] = await Promise.all([
    getCachedPublicEvents(),
    getPublicMembersDirectory(),
  ]);
  const [timelineEvents, posterUrls] = await Promise.all([
    getGlobalHistory(events),
    getCachedEventPosterUrls(events),
  ]);

  return (
    <TentangClient
      members={members}
      timelineEvents={timelineEvents}
      events={events}
      posterUrls={posterUrls}
    />
  );
}
