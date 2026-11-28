import { TentangClient } from '@/app/(public)/tentang/tentang-client';
import { getGlobalHistory } from '@/lib/config';
import { getCachedPublicEvents, getPublicMembersDirectory } from '@/lib/public-data';

export const revalidate = 60;

export const metadata = {
  title: 'Tentang Kami — Teater Dekik',
  description:
    'Kenali lebih dekat Teater Dekik — sejarah, visi misi, dan anggota-anggota yang menjaga semangat panggung tetap hidup.',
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
