'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { KeturunanDirectory } from '@/app/components/public/KeturunanDirectory';
import {
  buildTimelineEventMap,
  getTimelineEventHref,
  resolvePublicTimeline,
  type TimelineEventItem,
} from '@/lib/config';
import type { EventItem, MemberItem } from '@/lib/types';

interface TentangClientProps {
  members: MemberItem[];
  timelineEvents?: TimelineEventItem[];
  events?: EventItem[];
  referenceTime?: number;
}

export function TentangClient({
  members,
  timelineEvents,
  events = [],
  referenceTime,
}: TentangClientProps) {
  const activeTimeline = resolvePublicTimeline(timelineEvents, events, referenceTime);
  const timelineEventsById = buildTimelineEventMap(events);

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
      <section
        id="linimasa"
        className="grid grid-cols-1 lg:grid-cols-12 border-b border-paper-line scroll-mt-16"
      >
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
            {activeTimeline.map((item, index) => {
              const eventHref = getTimelineEventHref(item, timelineEventsById);
              return (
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
                    {eventHref && (
                      <Link
                        href={eventHref}
                        className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.14em] text-stage-burgundy hover:underline mt-3"
                      >
                        <span>Detail Pementasan</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Keturunan Anggota Directory on Forest Green Split */}
      <KeturunanDirectory members={members} showPageLink headingAs="h2" />
    </div>
  );
}
