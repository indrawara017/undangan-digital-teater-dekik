import { TentangClient } from '@/app/(public)/tentang/tentang-client';
import { getGlobalHistory } from '@/lib/config';
import { getCachedGlobalCast, getCachedMembers } from '@/lib/public-data';
import type { MemberItem } from '@/lib/types';

export const revalidate = 60;

export const metadata = {
  title: 'Tentang Kami — Teater Dekik',
  description:
    'Kenali lebih dekat Teater Dekik — sejarah, visi misi, dan anggota-anggota yang menjaga semangat panggung tetap hidup.',
  alternates: { canonical: '/tentang' },
};

export default async function TentangPage() {
  const [timelineEvents, dbMembers, globalCast] = await Promise.all([
    getGlobalHistory(),
    getCachedMembers(),
    getCachedGlobalCast(),
  ]);

  let members: MemberItem[] = dbMembers;

  if (members.length === 0 && globalCast.length > 0) {
    members = globalCast.map((m) => ({
      id: m.id,
      name: m.name,
      position: m.role || 'Anggota Teater Dekik',
      photo_url: m.photoUrl || '',
    }));
  }

  return <TentangClient members={members} timelineEvents={timelineEvents} />;
}
