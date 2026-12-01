'use client';

import { useState } from 'react';
import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { ArrowRight } from 'lucide-react';
import { KeturunanDirectory } from '@/app/components/public/KeturunanDirectory';
import { getEventPosterUrl } from '@/lib/assets';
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
  posterUrls?: Record<string, string>;
  referenceTime?: number;
}

const MISSION_PILLARS = [
  {
    code: '01',
    title: 'Mengembangkan Potensi',
    desc: 'Mengasah bakat keaktoran, penulisan naskah, penyutradaraan, hingga manajemen produksi panggung siswa secara terstruktur.',
  },
  {
    code: '02',
    title: 'Membangun Karakter',
    desc: 'Menanamkan nilai kedisiplinan, tanggung jawab, empati sosial, dan soliditas kerja sama tim dalam setiap proses latihan.',
  },
  {
    code: '03',
    title: 'Melestarikan Budaya',
    desc: 'Memproduksi pementasan teater yang bermakna, edukatif, dan peka mengangkat isu sosial maupun warisan budaya lokal.',
  },
  {
    code: '04',
    title: 'Bersinergi & Berdampak',
    desc: 'Merawat iklim kekeluargaan yang suportif antara anggota aktif dan alumni demi keberlanjutan karya lintas angkatan.',
  },
] as const;

const LEARNING_FIELDS = [
  {
    code: '01',
    title: 'Keaktoran & Olah Tubuh',
    desc: 'Latihan dasar seni peran, olah rasa, pengendalian vokal, kepekaan ekspresi, serta ketajaman konsentrasi panggung.',
  },
  {
    code: '02',
    title: 'Sastra & Penulisan Naskah',
    desc: 'Penggalian gagasan cerita, bedah struktur teks lakon, penciptaan naskah orisinal, dan pendalaman dramaturgi.',
  },
  {
    code: '03',
    title: 'Tata Artistik',
    desc: 'Perancangan visual pertunjukan yang mencakup properti panggung, tata cahaya, tata rias karakter, dan busana pentas.',
  },
  {
    code: '04',
    title: 'Manajemen Produksi',
    desc: 'Pengelolaan pertunjukan secara menyeluruh, mulai dari jadwal latihan, publikasi, hingga kendali tata panggung.',
  },
] as const;

const CORE_PROGRAMS = [
  {
    code: '01',
    title: 'Pentas Studi & Sarasehan',
    desc: 'Program evaluasi berkala sekaligus ruang dialektika seni panggung untuk menempa kesiapan anggota baru.',
  },
  {
    code: '02',
    title: 'Pementasan Berbasis Riset',
    desc: 'Produksi lakon yang berangkat dari observasi sosial kemasyarakatan sebagai aksi nyata yang berdampak bagi sekitar.',
  },
  {
    code: '03',
    title: 'Parade & Festival Teater',
    desc: 'Partisipasi aktif dalam ajang unjuk karya dan kompetisi seni pertunjukan pelajar di tingkat regional hingga nasional.',
  },
] as const;

function getTimelineItemSortTime(
  item: TimelineEventItem,
  eventsById: ReadonlyMap<string, Pick<EventItem, 'id' | 'slug' | 'title' | 'date'>>,
): number {
  const linkedEvent = item.eventId ? eventsById.get(item.eventId) : undefined;
  if (linkedEvent?.date) {
    const parsed = Date.parse(linkedEvent.date);
    if (Number.isFinite(parsed)) return parsed;
  }
  const yearMatch = item.year.match(/\b(19|20)\d{2}\b/);
  if (yearMatch) {
    return Date.UTC(Number(yearMatch[0]), 0, 1);
  }
  return 0;
}

export function TentangClient({
  members,
  timelineEvents,
  events = [],
  posterUrls,
  referenceTime,
}: TentangClientProps) {
  const [failedPosters, setFailedPosters] = useState<Record<string, boolean>>({});
  const activeTimeline = resolvePublicTimeline(timelineEvents, events, referenceTime);
  const timelineEventsById = buildTimelineEventMap(events);
  const orderedTimeline = [...activeTimeline].sort(
    (a, b) =>
      getTimelineItemSortTime(b, timelineEventsById) -
      getTimelineItemSortTime(a, timelineEventsById),
  );

  return (
    <div className="min-h-dvh">
      {/* Noir Hero Statement */}
      <section className="bg-stage-noir text-stage-noir-ink pt-28 sm:pt-36 pb-14 sm:pb-20 px-4 sm:px-8 border-b border-stage-noir-line">
        <div className="max-w-5xl mx-auto">
          <p className="text-micro font-mono tracking-[0.24em] text-primary uppercase mb-4">
            Seni Drama · SMA Negeri 1 Kraksaan · Berdiri 18 Juli 2010
          </p>
          <h1 className="text-[clamp(2rem,5.5vw,3.75rem)] font-extrabold uppercase tracking-tight leading-[0.95]">
            Teater{' '}
            <span className="font-serif-editorial italic font-normal lowercase">
              Dekik
            </span>
          </h1>
          <p className="mt-6 font-serif-editorial text-xl sm:text-3xl text-stage-noir-ink/95 leading-relaxed max-w-4xl">
            Ekstrakurikuler seni pertunjukan di SMA Negeri 1 Kraksaan yang menjadi wadah utama siswa mengeksplorasi seni peran, sastra, dan tata panggung.
          </p>
          <p className="mt-5 text-sm sm:text-base text-stage-noir-muted leading-relaxed max-w-3xl">
            Mengusung semboyan resmi &ldquo;Bersatu, Bersama dan Terus Berkarya&rdquo;, Teater Dekik tidak hanya mengejar penciptaan karya yang estetis, melainkan hadir sebagai laboratorium kreatif untuk membentuk karakter, kepercayaan diri, kepemimpinan, dan kepekaan sosial — merawat nilai budaya lokal lewat riset masyarakat dan pementasan lakon sebagai refleksi kehidupan nyata.
          </p>
        </div>
      </section>

      {/* Visi & Misi Architectural Split on Paper */}
      <section
        aria-label="Visi dan Misi"
        className="bg-paper text-paper-ink border-b border-paper-line"
      >
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-6 border-b lg:border-b-0 lg:border-r border-paper-line">
            <div>
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-cobalt mb-3">
                Visi Kami
              </p>
              <p className="font-serif-editorial text-xl sm:text-2xl lg:text-[1.65rem] text-paper-ink leading-snug">
                Menjadi ruang kreatif unggulan yang adaptif dalam melestarikan seni pertunjukan, sekaligus membentuk generasi muda yang berkarakter tangguh, berwawasan luas, dan berdedikasi tinggi dalam berkarya.
              </p>
            </div>
            <p className="text-nano font-mono uppercase tracking-[0.18em] text-paper-muted border-t border-paper-line pt-4">
              Semboyan · Bersatu, Bersama dan Terus Berkarya
            </p>
          </div>

          <div className="lg:col-span-7 p-8 sm:p-10 lg:p-12">
            <p className="text-micro font-mono uppercase tracking-[0.22em] text-cobalt mb-6">
              Empat Pilar Misi
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8">
              {MISSION_PILLARS.map((item) => (
                <div key={item.code} className="space-y-1.5">
                  <p className="text-nano font-mono uppercase tracking-[0.18em] text-paper-muted">
                    {item.code}
                  </p>
                  <h2 className="text-base sm:text-lg font-bold text-paper-ink">
                    {item.title}
                  </h2>
                  <p className="text-sm text-paper-ink/80 leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Bidang Pembelajaran & Kegiatan Utama on Noir */}
      <section
        aria-label="Bidang Pembelajaran dan Kegiatan Utama"
        className="bg-stage-noir text-stage-noir-ink border-b border-stage-noir-line py-14 sm:py-18 px-4 sm:px-8"
      >
        <div className="max-w-6xl mx-auto space-y-12 sm:space-y-14">
          <div className="space-y-6">
            <div>
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-primary mb-2">
                Laboratorium Kreatif
              </p>
              <h2 className="font-serif-editorial text-2xl sm:text-4xl font-normal tracking-tight">
                Bidang <span className="font-sans italic">Pembelajaran</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-stage-noir-line divide-y sm:divide-y-0 sm:divide-x divide-stage-noir-line">
              {LEARNING_FIELDS.map((field) => (
                <div key={field.code} className="p-6 sm:p-7 space-y-2.5">
                  <p className="text-nano font-mono uppercase tracking-[0.2em] text-primary">
                    {field.code}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-stage-noir-ink">
                    {field.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stage-noir-muted leading-relaxed">
                    {field.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <p className="text-micro font-mono uppercase tracking-[0.22em] text-primary mb-2">
                Program Inti
              </p>
              <h2 className="font-serif-editorial text-2xl sm:text-4xl font-normal tracking-tight">
                Kegiatan <span className="font-sans italic">Utama</span>
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 border border-stage-noir-line divide-y md:divide-y-0 md:divide-x divide-stage-noir-line">
              {CORE_PROGRAMS.map((program) => (
                <div key={program.code} className="p-6 sm:p-7 space-y-2.5">
                  <p className="text-nano font-mono uppercase tracking-[0.2em] text-primary">
                    {program.code}
                  </p>
                  <h3 className="text-base sm:text-lg font-bold text-stage-noir-ink">
                    {program.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-stage-noir-muted leading-relaxed">
                    {program.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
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
              Kilas balik pertumbuhan ruang kreatif, penciptaan naskah, dan pementasan lintas angkatan yang membentuk Teater Dekik hari ini.
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 bg-stage-sand text-paper-ink p-8 sm:p-12 lg:p-14">
          <div className="border-t border-paper-line divide-y divide-paper-line">
            {orderedTimeline.map((item, index) => {
              const eventHref = getTimelineEventHref(item, timelineEventsById);
              const posterUrl =
                item.eventId && !failedPosters[item.eventId]
                  ? posterUrls
                    ? posterUrls[item.eventId] || ''
                    : getEventPosterUrl(item.eventId)
                  : '';
              return (
                <div
                  key={item.id || `${item.year}-${index}`}
                  className="py-6 sm:py-8 grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-3 sm:gap-6 items-start"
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
                  <div className="flex flex-col sm:flex-row items-start gap-4 min-w-0">
                    {posterUrl && (
                      <Link
                        href={eventHref || '/events'}
                        aria-label={`Poster ${item.title}`}
                        className="relative w-24 sm:w-20 aspect-[9/16] shrink-0 overflow-hidden border border-paper-line bg-stage-noir/10 hover:opacity-90 transition-opacity"
                      >
                        <OptimizedImage
                          src={posterUrl}
                          alt={`Poster ${item.title}`}
                          fill
                          sizes="80px"
                          onError={() => {
                            if (item.eventId) {
                              setFailedPosters((prev) => ({
                                ...prev,
                                [item.eventId!]: true,
                              }));
                            }
                          }}
                          className="object-cover"
                        />
                      </Link>
                    )}

                    <div className="min-w-0 flex-1">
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
