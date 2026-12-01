'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { ArrowRight, Users } from 'lucide-react';
import {
  filterMembersByGeneration,
  formatGenerationBadge,
  formatGenerationLabel,
  getAvailableGenerations,
  getLatestGeneration,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import type { MemberItem } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface KeturunanDirectoryProps {
  members: MemberItem[];
  showPageLink?: boolean;
  headingAs?: 'h1' | 'h2';
  sectionId?: string;
}

export function KeturunanDirectory({
  members,
  showPageLink = false,
  headingAs = 'h2',
  sectionId = 'keturunan',
}: KeturunanDirectoryProps) {
  const availableGenerations = useMemo(
    () => getAvailableGenerations(members),
    [members],
  );
  const latestGeneration = useMemo(
    () => getLatestGeneration(members),
    [members],
  );

  const [userSelectedGen, setUserSelectedGen] = useState<number | 'all' | null>(null);

  const activeGeneration: number | 'all' = useMemo(() => {
    if (userSelectedGen === 'all') return 'all';
    if (
      typeof userSelectedGen === 'number' &&
      availableGenerations.includes(userSelectedGen)
    ) {
      return userSelectedGen;
    }
    return latestGeneration ?? 'all';
  }, [userSelectedGen, availableGenerations, latestGeneration]);

  const generationCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const member of members) {
      if (
        typeof member.generation === 'number' &&
        Number.isInteger(member.generation) &&
        member.generation >= 1
      ) {
        counts.set(member.generation, (counts.get(member.generation) ?? 0) + 1);
      }
    }
    return counts;
  }, [members]);

  const visibleMembers = useMemo(() => {
    const filtered = filterMembersByGeneration(members, activeGeneration);
    return sortMembersByGenerationAndName(filtered, 'desc');
  }, [members, activeGeneration]);

  if (members.length === 0) {
    return null;
  }

  const HeadingTag = headingAs;
  const activeHeadingLabel =
    activeGeneration === 'all'
      ? 'Semua Keturunan'
      : formatGenerationLabel(activeGeneration);

  return (
    <section
      id={sectionId}
      className="bg-stage-forest text-stage-sand py-14 sm:py-20 px-4 sm:px-8"
      aria-label="Direktori Keturunan Anggota Teater Dekik"
    >
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 mb-7 border-b border-stage-sand/25">
          <div>
            <p className="text-micro font-mono uppercase tracking-[0.22em] opacity-75 mb-1">
              Struktur Keturunan Anggota
            </p>
            <HeadingTag className="font-serif-editorial text-3xl sm:text-4xl font-normal">
              {activeHeadingLabel}
            </HeadingTag>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] opacity-85">
              <Users className="w-4 h-4" />
              <span>
                {visibleMembers.length} anggota
                {activeGeneration !== 'all' && availableGenerations.length > 1
                  ? ` · dari ${members.length} total`
                  : ''}
              </span>
            </div>

            {showPageLink && (
              <Link
                href="/keturunan"
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.16em] text-stage-sand underline underline-offset-4 hover:text-primary transition-colors"
              >
                <span>Halaman Keturunan</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            )}
          </div>
        </div>

        {availableGenerations.length > 0 && (
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1 mb-8 sm:flex-wrap sm:overflow-visible sm:pb-0"
            role="group"
            aria-label="Pilih angkatan keturunan"
          >
            {availableGenerations.map((gen) => {
              const isSelected = activeGeneration === gen;
              const isLatest = gen === latestGeneration;
              const count = generationCounts.get(gen) ?? 0;

              return (
                <button
                  key={gen}
                  type="button"
                  onClick={() => setUserSelectedGen(gen)}
                  aria-pressed={isSelected}
                  className={cn(
                    'inline-flex items-center gap-1.5 min-h-11 sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer tabular-nums whitespace-nowrap shrink-0',
                    isSelected
                      ? 'bg-stage-sand text-stage-forest border-stage-sand font-semibold'
                      : 'bg-transparent text-stage-sand/85 border-stage-sand/30 hover:border-stage-sand hover:text-stage-sand',
                  )}
                >
                  <span>Keturunan {gen}</span>
                  {isLatest && (
                    <span
                      className={cn(
                        'text-[10px] px-1.5 py-0.2',
                        isSelected
                          ? 'bg-stage-forest text-stage-sand'
                          : 'bg-stage-sand/15 text-stage-sand',
                      )}
                    >
                      Terbaru
                    </span>
                  )}
                  <span className="opacity-65">({count})</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => setUserSelectedGen('all')}
              aria-pressed={activeGeneration === 'all'}
              className={cn(
                'inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-mono uppercase tracking-[0.14em] border transition-colors cursor-pointer tabular-nums',
                activeGeneration === 'all'
                  ? 'bg-stage-sand text-stage-forest border-stage-sand font-semibold'
                  : 'bg-transparent text-stage-sand/85 border-stage-sand/30 hover:border-stage-sand hover:text-stage-sand',
              )}
            >
              <span>Semua</span>
              <span className="opacity-65">({members.length})</span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-5 sm:gap-6">
          {visibleMembers.map((member) => (
            <article key={member.id} className="group">
              <div className="relative aspect-square w-full bg-stage-noir overflow-hidden border border-stage-sand/20 mb-2.5">
                {member.photo_url ? (
                  <OptimizedImage
                    src={member.photo_url}
                    alt={member.name}
                    fill
                    withBlur
                    sizes="(max-width: 640px) 50vw, (max-width: 768px) 33vw, (max-width: 1024px) 25vw, 20vw"
                    className="object-cover grayscale group-hover:grayscale-0 transition-all duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stage-sand/50 text-2xl font-serif-editorial">
                    {member.name?.[0]?.toUpperCase() || '?'}
                  </div>
                )}

                {member.generation && (
                  <span className="absolute top-2 left-2 bg-stage-noir/85 text-stage-sand border border-stage-sand/25 px-2 py-0.5 text-[10px] font-mono uppercase tracking-[0.12em] tabular-nums">
                    {formatGenerationBadge(member.generation)}
                  </span>
                )}
              </div>

              <p className="text-sm font-semibold text-stage-sand truncate">
                {member.name}
              </p>
              <p className="text-nano font-mono uppercase tracking-[0.14em] text-stage-sand/75 truncate mt-0.5">
                {member.position || 'Anggota'}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
