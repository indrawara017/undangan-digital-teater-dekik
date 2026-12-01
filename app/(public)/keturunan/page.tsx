import { KeturunanView } from './_components';
import { getPublicMembersDirectory } from '@/lib/public-data';
import { getLatestGeneration } from '@/lib/members';

export const revalidate = 60;

export const metadata = {
  title: 'Keturunan Anggota — Teater Dekik',
  description:
    'Direktori resmi Keturunan Anggota Teater Dekik per angkatan lengkap dengan profil 1:1 dan struktur formal.',
  alternates: { canonical: '/keturunan' },
};

export default async function KeturunanPage() {
  const members = await getPublicMembersDirectory();
  const latestGeneration = getLatestGeneration(members);

  return <KeturunanView members={members} latestGeneration={latestGeneration} />;
}
