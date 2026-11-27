'use client';

import Image from 'next/image';
import { Users } from 'lucide-react';
import type { TimelineEventItem } from '@/lib/config';
import type { MemberItem } from '@/lib/types';

interface TentangClientProps {
  members: MemberItem[];
  timelineEvents?: TimelineEventItem[];
}

const fallbackTimelineEvents: TimelineEventItem[] = [
  {
    year: '18 Juli 2010',
    title: 'Awal Mula & Titik Temu',
    desc: 'Pertemuan sekelompok pegiat seni muda di ruang sederhana yang menyatukan tekad untuk mendirikan wadah teater independen.',
    tag: 'Kelahiran',
  },
  {
    year: '2021',
    title: 'Pementasan Perdana',
    desc: 'Menggelar lakon perdana di panggung alternatif sebagai karya orisinal pertama Teater Dekik.',
    tag: 'Pentas Pertama',
  },
  {
    year: '2023',
    title: 'Regenerasi & Kolaborasi',
    desc: 'Memperkuat departemen musik & artistik serta menjalin kolaborasi lintas seni panggung.',
    tag: 'Kolaborasi',
  },
  {
    year: '2025',
    title: 'Panggung Terbuka',
    desc: 'Menyelenggarakan pementasan berskala lebih luas disertai dokumentasi pertunjukan untuk publik.',
    tag: 'Pentas Terbuka',
  },
  {
    year: '2026',
    title: 'E-Tiket & Ruang Digital',
    desc: 'Meluncurkan sistem ticketing terintegrasi dan undangan digital eksklusif bagi penonton setia.',
    tag: 'Transformasi',
  },
];

export function TentangClient({ members, timelineEvents }: TentangClientProps) {
  const activeTimeline =
    timelineEvents && timelineEvents.length > 0 ? timelineEvents : fallbackTimelineEvents;

  return (
    <div className="min-h-screen">
      {/* Noir Hero Statement */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-14 sm:pb-20 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-5xl mx-auto">
          <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-4">
            Tentang Kami · Berdiri 18 Juli 2010
          </p>
          <h1 className="text-[clamp(2rem,5.5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
            Teater{' '}
            <span className="font-serif-editorial italic font-normal lowercase">
              Dekik
            </span>
          </h1>
          <p className="mt-6 font-serif-editorial text-xl sm:text-3xl text-stage-noir-ink/90 leading-relaxed max-w-4xl">
            Komunitas seni pertunjukan independen yang percaya bahwa panggung bukan sekadar hiburan,
            melainkan ruang menyuarakan gagasan, mengasah empati, dan bertumbuh lewat kerja kolektif.
          </p>
        </div>
      </section>

      {/* Visi · Misi · Nilai Architectural Strip */}
      <section className="bg-paper text-paper-ink border-b border-paper-line">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-paper-line">
          {[
            {
              title: 'Visi',
              desc: 'Menjadi ruang teater yang inspiratif, inklusif, dan konsisten melahirkan karya panggung berkualitas.',
            },
            {
              title: 'Misi',
              desc: 'Menumbuhkan kecintaan pada seni pertunjukan sekaligus memberi ruang aman bagi setiap individu berekspresi.',
            },
            {
              title: 'Nilai',
              desc: 'Kolaborasi jujur, keberanian bereksperimen, dan dedikasi penuh dalam setiap proses penciptaan.',
            },
          ].map((item) => (
            <div key={item.title} className="p-8 sm:p-10">
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-cobalt mb-3">
                {item.title}
              </p>
              <p className="text-sm sm:text-base text-paper-ink/85 leading-relaxed">
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Burgundy × Sand Sticky Split Timeline */}
      <section className="grid grid-cols-1 lg:grid-cols-12 border-b border-paper-line">
        <div className="lg:col-span-5 bg-stage-burgundy text-stage-sand">
          <div className="lg:sticky lg:top-16 p-8 sm:p-12 lg:p-14">
            <p className="text-micro font-mono tracking-[0.24em] uppercase opacity-75 mb-3">
              Linimasa
            </p>
            <h2 className="font-serif-editorial text-3xl sm:text-5xl font-normal leading-[1.04]">
              Jejak Langkah <span className="font-sans italic">Panggung</span>
            </h2>
            <p className="mt-4 text-sm sm:text-base opacity-85 leading-relaxed">
              Kilas balik pertumbuhan ruang, naskah, dan pertemuan lintas disiplin yang membentuk Teater Dekik hari ini.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-stage-sand text-paper-ink p-8 sm:p-12 lg:p-14">
          <div className="border-t border-paper-line divide-y divide-paper-line">
            {activeTimeline.map((item, index) => (
              <div
                key={item.id || `${item.year}-${index}`}
                className="py-6 sm:py-8 grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-3 sm:gap-6 items-baseline"
              >
                <span
                  className={`font-serif-editorial font-semibold text-stage-burgundy ${
                    item.year.length > 6
                      ? 'text-2xl sm:text-2xl leading-tight'
                      : 'text-3xl sm:text-4xl leading-none'
                  }`}
                >
                  {item.year}
                </span>
                <div>
                  {item.tag && (
                    <p className="text-nano font-mono uppercase tracking-[0.18em] text-paper-muted mb-1">
                      {item.tag}
                    </p>
                  )}
                  <h3 className="text-lg sm:text-xl font-bold text-paper-ink">
                    {item.title}
                  </h3>
                  <p className="text-sm text-paper-muted leading-relaxed mt-2">
                    {item.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Members Directory on Forest Green Split */}
      {members.length > 0 && (
        <section className="bg-stage-forest text-stage-sand py-14 sm:py-20 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-10 border-b border-stage-sand/25">
              <div>
                <p className="text-micro font-mono uppercase tracking-[0.22em] opacity-75 mb-1">
                  Ensemble Komunitas
                </p>
                <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal">
                  Anggota &amp; Pengurus
                </h2>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] opacity-80">
                <Users className="w-4 h-4" />
                <span>{members.length} seniman</span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {members.map((member) => (
                <div key={member.id} className="group">
                  <div className="aspect-[3/4] w-full bg-stage-noir overflow-hidden border border-stage-sand/20 mb-2.5">
                    {member.photo_url ? (
                      <Image
                        src={member.photo_url}
                        alt={member.name}
                        width={240}
                        height={320}
                        className="object-cover w-full h-full grayscale group-hover:grayscale-0 transition-all duration-300"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stage-sand/50 text-2xl font-serif-editorial">
                        {member.name?.[0]?.toUpperCase() || '?'}
                      </div>
                    )}
                  </div>
                  <p className="text-sm font-semibold text-stage-sand truncate">{member.name}</p>
                  {member.position && (
                    <p className="text-nano font-mono uppercase tracking-[0.14em] text-stage-sand/70 truncate mt-0.5">
                      {member.position}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
