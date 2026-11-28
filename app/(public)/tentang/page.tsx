import { TentangClient } from '@/app/(public)/tentang/tentang-client';
import { getGlobalHistory } from '@/lib/config';
import { getCachedPublicEvents, getPublicMembersDirectory } from '@/lib/public-data';

export const revalidate = 60;

export const metadata = {
  title: 'Tentang Kami — Teater Dekik',
  description:
    'Profil resmi Teater Dekik (Seni Drama SMA Negeri 1 Kraksaan, berdiri 18 Juli 2010): semboyan Bersatu, Bersama dan Terus Berkarya, visi & misi, bidang pembelajaran, kegiatan utama, linimasa sejarah, serta keturunan anggota.',
  alternates: { canonical: '/tentang' },
};

export default async function TentangPage() {
  const [events, members] = await Promise.all([
    getCachedPublicEvents(),
    getPublicMembersDirectory(),
  ]);
  const timelineEvents = await getGlobalHistory(events);

  return <TentangClient members={members} timelineEvents={timelineEvents} events={events} />;
}
