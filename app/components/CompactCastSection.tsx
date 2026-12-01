'use client';

import { useState } from 'react';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { motion, AnimatePresence, Variants } from 'framer-motion';
import { Search, X, Users, Sparkles } from 'lucide-react';
import { ScriptTypewriterHeader } from './ScriptTypewriterHeader';

export interface CastMember {
  id: string;
  name: string;
  role: string;
  photoUrl: string;
}

interface CompactCastSectionProps {
  castList: CastMember[];
  onZoomImage: (url: string) => void;
}

const gridContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.08,
    },
  },
};

const cardItemVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.95 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
  },
};

export function CompactCastSection({ castList, onZoomImage }: CompactCastSectionProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  if (castList.length === 0) return null;

  // Show up to 6 items on main invitation page in a compact single row (desktop) / 2 rows (mobile)
  const teaserList = castList.slice(0, 6);
  const hasMore = castList.length > 6;

  // Filter full cast list inside modal
  const filteredCast = castList.filter(
    (member) =>
      member.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      member.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="w-full space-y-6 md:space-y-8">
      <ScriptTypewriterHeader title="Pemeran & Tim Produksi" subtitle="Jajaran Seniman" align="center" />

      {/* Main Page Compact Teaser Grid */}
      <motion.div
        variants={gridContainerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: false, amount: 0.15 }}
        className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5 max-w-4xl mx-auto px-2"
      >
        {teaserList.map((member, idx) => {
          const roles = member.role ? member.role.split(/[,&]/).map((r) => r.trim()).filter(Boolean) : ['Pemeran / Tim'];

          return (
            <motion.div
              key={`${member.id}-${idx}`}
              variants={cardItemVariants}
              whileHover={{
                scale: 1.05,
                y: -3,
                transition: { type: 'spring', stiffness: 400, damping: 25 }
              }}
              whileTap={{ scale: 0.96 }}
              onClick={() => member.photoUrl && onZoomImage(member.photoUrl)}
              className={`mac-glass group relative rounded-control p-1.5 sm:p-2 transition-colors duration-300 hover:border-primary-border flex flex-col justify-between ${
                member.photoUrl ? 'cursor-zoom-in' : ''
              }`}
            >
              {/* Photo Frame */}
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface rounded-compact">
                {member.photoUrl ? (
                  <motion.img
                    src={member.photoUrl}
                    alt={member.name}
                    whileHover={{ scale: 1.08 }}
                    transition={{ duration: 0.35, ease: 'easeOut' }}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-content-subtle">
                    <Users className="w-6 h-6 opacity-40" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-page/70 via-transparent to-transparent opacity-60 group-hover:opacity-20 transition-opacity duration-300 pointer-events-none" />
              </div>

              {/* Text Info Below Photo */}
              <div className="pt-2 pb-0.5 text-center flex flex-col items-center gap-0.5 w-full min-w-0">
                <p className="text-micro sm:text-xs font-semibold text-content truncate w-full group-hover:text-primary-content transition-colors">
                  {member.name}
                </p>

                <div className="w-full flex flex-col items-center justify-center min-h-[16px]">
                  {roles.slice(0, 1).map((r, rIdx) => (
                    <p key={rIdx} className="text-nano uppercase tracking-wider text-primary-content/90 font-medium truncate w-full leading-tight">
                      {r}
                    </p>
                  ))}
                </div>
              </div>
            </motion.div>
          );
        })}
      </motion.div>

      {/* CTA Button to View Full Cast Modal */}
      {hasMore && (
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false, amount: 0.3 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="text-center pt-2"
        >
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="mac-glass inline-flex items-center gap-2 px-5 py-2.5 hover:bg-glass-hover hover:border-primary-border text-content-secondary hover:text-content text-xs font-medium uppercase tracking-wider rounded-pill transition-all duration-300 group hover:scale-105 cursor-pointer"
          >
            <Users className="w-3.5 h-3.5 text-primary group-hover:scale-110 transition-transform" />
            <span>Lihat Seluruh Seniman ({castList.length})</span>
            <Sparkles className="w-3 h-3 text-primary opacity-70 group-hover:opacity-100 transition-opacity ml-0.5" />
          </button>
        </motion.div>
      )}

      {/* Full Roster Modal Gallery */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-8 bg-backdrop backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 20 }}
              transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              className="mac-glass-elevated relative w-full max-w-4xl max-h-[88vh] rounded-window flex flex-col overflow-hidden"
            >
              {/* Modal Header */}
              <div className="p-4 sm:p-5 border-b border-line flex items-center justify-between bg-glass-subtle shrink-0">
                <div className="space-y-0.5">
                  <h3 className="font-cormorant text-xl sm:text-2xl font-medium text-content">
                    Jajaran Seniman &amp; Tim Produksi
                  </h3>
                  <p className="text-micro text-content-muted font-light">
                    Total {castList.length} seniman dan tim kreatif pementasan ini
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Tutup daftar seniman"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 text-content-muted hover:text-content hover:bg-glass-hover rounded-pill transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search Bar */}
              <div className="p-3 sm:p-4 border-b border-line-subtle bg-glass-subtle shrink-0">
                <div className="relative w-full max-w-md mx-auto">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-content-subtle" />
                  <input
                    type="text"
                    placeholder="Cari nama seniman atau peran..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="mac-control-surface w-full pl-9 pr-4 py-2 rounded-control text-xs text-content placeholder-content-subtle focus:outline-none focus:border-primary-border transition-colors"
                  />
                </div>
              </div>

              {/* Modal Grid Body */}
              <div className="p-4 sm:p-5 overflow-y-auto flex-1">
                {filteredCast.length === 0 ? (
                  <div className="py-12 text-center text-content-subtle space-y-2">
                    <p className="text-xs font-medium">Tidak ada seniman yang cocok dengan pencarian.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-2 sm:gap-3">
                    {filteredCast.map((member, idx) => {
                      const roles = member.role ? member.role.split(/[,&]/).map((r) => r.trim()).filter(Boolean) : ['Pemeran / Tim'];

                      return (
                        <div
                          key={`modal-${member.id}-${idx}`}
                          onClick={() => {
                            if (member.photoUrl) onZoomImage(member.photoUrl);
                          }}
                          className={`mac-glass group relative hover:border-primary-border rounded-control p-1.5 transition-all duration-300 hover:bg-glass-hover flex flex-col justify-between ${
                            member.photoUrl ? 'cursor-zoom-in' : ''
                          }`}
                        >
                          <div className="relative aspect-[3/4] w-full overflow-hidden bg-surface rounded-compact mb-1.5">
                            {member.photoUrl ? (
                              <OptimizedImage
                                src={member.photoUrl}
                                alt={member.name}
                                fill
                                withBlur
                                sizes="(max-width: 640px) 33vw, 180px"
                                className="object-cover group-hover:scale-106 transition-transform duration-300"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-content-subtle">
                                <Users className="w-6 h-6 opacity-40" />
                              </div>
                            )}
                          </div>
                          <div className="text-center space-y-0.5 min-w-0 w-full">
                            <p className="text-nano sm:text-xs font-semibold text-content truncate group-hover:text-primary-content">
                              {member.name}
                            </p>
                            <div className="w-full flex flex-col items-center justify-center min-h-[14px]">
                              {roles.slice(0, 1).map((r, rIdx) => (
                                <p key={rIdx} className="text-nano uppercase tracking-wider text-primary-content/90 font-medium truncate w-full leading-tight">
                                  {r}
                                </p>
                              ))}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
