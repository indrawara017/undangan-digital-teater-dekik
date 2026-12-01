'use client';

import { useState } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { Search, Users, X } from 'lucide-react';

export interface EditorialCastMember {
  id: string;
  name: string;
  role: string;
  photoUrl: string;
}

interface EditorialCastSectionProps {
  castList: EditorialCastMember[];
  onZoomImage: (url: string) => void;
}

export function EditorialCastSection({
  castList,
  onZoomImage,
}: EditorialCastSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  if (castList.length === 0) return null;

  const teaserList = castList.slice(0, 8);
  const hasMore = castList.length > 8;

  const filteredCast = castList.filter(
    (member) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <section
      aria-label="Pemeran dan Tim Produksi"
      className="bg-stage-forest text-stage-sand py-14 sm:py-20 px-4 sm:px-8 border-y border-stage-noir-line"
    >
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <p className="text-micro font-mono uppercase tracking-[0.24em] text-stage-sand/70 mb-2">
            Ensemble &amp; Kreatif
          </p>
          <h2 className="font-serif-editorial text-3xl sm:text-4xl font-normal tracking-tight leading-tight">
            Pemeran &amp; <span className="font-sans italic">Tim Pementasan</span>
          </h2>
          <p className="mt-3 text-sm text-stage-sand/80 leading-relaxed">
            Para aktor, sutradara, pemusik, dan penata artistik yang menghidupkan lakon ini.
          </p>
          {hasMore && (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 border border-stage-sand/40 text-xs font-mono uppercase tracking-[0.16em] text-stage-sand hover:bg-stage-sand hover:text-stage-forest transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Lihat Semua ({castList.length})</span>
            </button>
          )}
        </div>

        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5 sm:gap-6">
          {teaserList.map((member, idx) => (
            <div
              key={`${member.id}-${idx}`}
              onClick={() => member.photoUrl && onZoomImage(member.photoUrl)}
              className={`group flex flex-col ${member.photoUrl ? 'cursor-zoom-in' : ''}`}
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-stage-noir border border-stage-sand/20">
                {member.photoUrl ? (
                  <OptimizedImage
                    src={member.photoUrl}
                    alt={member.name}
                    fill
                    withBlur
                    sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 200px"
                    className="object-cover grayscale contrast-125 group-hover:grayscale-0 group-hover:scale-105 transition-all duration-500"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-stage-sand/40">
                    <Users className="w-6 h-6" />
                  </div>
                )}
              </div>
              <p className="mt-2.5 text-sm font-semibold text-stage-sand truncate">
                {member.name}
              </p>
              <p className="text-micro font-mono uppercase tracking-[0.14em] text-stage-sand/70 truncate">
                {member.role}
              </p>
            </div>
          ))}
        </div>
      </div>

      {isModalOpen && (
        <div
          onClick={() => setIsModalOpen(false)}
          className="fixed inset-0 z-[120] bg-backdrop p-4 sm:p-6 backdrop-blur-md flex items-center justify-center"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-stage-forest text-stage-sand border border-stage-sand/30 w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-stage-sand/20 flex items-center justify-between gap-4">
              <div>
                <p className="text-nano font-mono uppercase tracking-[0.2em] text-stage-sand/70">
                  Direktori Seniman
                </p>
                <h3 className="font-serif-editorial text-2xl">
                  Seluruh Pemeran &amp; Tim ({castList.length})
                </h3>
              </div>
              <button
                type="button"
                aria-label="Tutup daftar seniman"
                onClick={() => setIsModalOpen(false)}
                className="p-2 border border-stage-sand/30 text-stage-sand hover:bg-stage-sand hover:text-stage-forest transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-3 border-b border-stage-sand/20">
              <div className="relative">
                <Search className="w-4 h-4 text-stage-sand/60 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama atau peran..."
                  className="w-full pl-9 pr-3 py-2 bg-stage-noir/40 border border-stage-sand/25 text-sm text-stage-sand placeholder:text-stage-sand/50 focus:outline-none focus:border-stage-sand"
                />
              </div>
            </div>

            <div className="p-5 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
              {filteredCast.map((member, idx) => (
                <div
                  key={`${member.id}-modal-${idx}`}
                  onClick={() => member.photoUrl && onZoomImage(member.photoUrl)}
                  className={`group flex flex-col ${member.photoUrl ? 'cursor-zoom-in' : ''}`}
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-stage-noir border border-stage-sand/20">
                    {member.photoUrl ? (
                      <OptimizedImage
                        src={member.photoUrl}
                        alt={member.name}
                        fill
                        withBlur
                        sizes="(max-width: 640px) 50vw, 200px"
                        className="object-cover grayscale group-hover:grayscale-0 transition-all"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-stage-sand/40">
                        <Users className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-stage-sand truncate">
                    {member.name}
                  </p>
                  <p className="text-micro font-mono uppercase tracking-[0.12em] text-stage-sand/70 truncate">
                    {member.role}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
