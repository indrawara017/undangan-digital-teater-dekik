import Link from 'next/link';
import { ArrowRight, Users } from 'lucide-react';
import { KeturunanDirectory } from '@/app/components/public/KeturunanDirectory';
import { getPublicMembersDirectory } from '@/lib/public-data';
import { formatGenerationLabel, getLatestGeneration } from '@/lib/members';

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

  return (
    <div className="font-geist">
      <section className="bg-stage-noir text-stage-noir-ink border-b border-stage-noir-line pt-28 sm:pt-32 pb-14 sm:pb-18 px-4 sm:px-8">
        <div className="max-w-6xl mx-auto flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-3xl">
            <p className="text-micro font-mono uppercase tracking-[0.22em] text-primary mb-4">
              Keluarga Besar &middot; Regenerasi Teater Dekik
            </p>
            <h1 className="font-serif-editorial text-4xl sm:text-6xl font-normal tracking-tight leading-[1.04]">
              Keturunan Anggota{' '}
              <span className="italic text-primary">Teater Dekik</span>
            </h1>
            <p className="text-base sm:text-lg text-stage-noir-muted mt-5 leading-relaxed max-w-2xl">
              Susunan struktural formal anggota Teater Dekik lintas keturunan. Secara
              otomatis menampilkan angkatan terbaru{' '}
              {latestGeneration
                ? `(${formatGenerationLabel(latestGeneration)})`
                : ''}{' '}
              beserta arsip angkatan sebelumnya.
            </p>
          </div>

          <Link
            href="/tentang"
            className="inline-flex w-fit items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-stage-noir-ink hover:text-primary transition-colors border border-stage-noir-line px-4 py-2.5 shrink-0"
          >
            <span>Sejarah &amp; Tentang</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {members.length > 0 ? (
        <KeturunanDirectory members={members} headingAs="h2" />
      ) : (
        <section className="bg-stage-forest text-stage-sand py-20 px-4 sm:px-8">
          <div className="max-w-3xl mx-auto border border-stage-sand/25 bg-stage-noir/35 p-10 text-center">
            <Users className="w-8 h-8 mx-auto mb-3 opacity-70" />
            <h2 className="font-serif-editorial text-2xl mb-2">
              Data Keturunan Belum Tersedia
            </h2>
            <p className="text-sm text-stage-sand/75">
              Daftar keturunan anggota dan struktur formalnya sedang diperbarui oleh
              pengurus Teater Dekik.
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
