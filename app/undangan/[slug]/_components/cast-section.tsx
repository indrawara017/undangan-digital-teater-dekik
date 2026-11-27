'use client';

import { motion, Variants } from 'framer-motion';
import { CompactCastSection } from '@/app/components/CompactCastSection';

const premiumStagger: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1, delayChildren: 0.15 }
  }
};

const premiumFadeIn: Variants = {
  hidden: { opacity: 0, y: 24, scale: 0.98 },
  visible: { 
    opacity: 1, 
    y: 0, 
    scale: 1,
    transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } 
  }
};

import type { StorageFileItem } from '@/lib/types';

interface AssignedCastItem {
  memberId?: string;
  id?: string;
  name: string;
  role: string;
  photoUrl: string;
}

interface CastSectionProps {
  assignedCast: AssignedCastItem[];
  cast: StorageFileItem[];
  getAssetUrl: (path: string) => string;
  setZoomedImage: (url: string) => void;
}

export function CastSection({ assignedCast, cast, getAssetUrl, setZoomedImage }: CastSectionProps) {
  const castList = assignedCast.length > 0 
    ? assignedCast.map((member) => ({
        id: member.memberId || member.id || member.name,
        name: member.name,
        role: member.role,
        photoUrl: member.photoUrl
      }))
    : cast.length > 0
    ? cast.map((item) => ({
        id: item.name,
        name: item.name.split('.')[0].replace(/[-_]/g, ' '),
        role: 'Pemeran / Tim',
        photoUrl: getAssetUrl(`cast/${item.name}`)
      }))
    : [];

  if (castList.length === 0) return null;

  return (
    <motion.section 
      initial="hidden"
      whileInView="visible"
      viewport={{ once: false, amount: 0.15, margin: "0px 0px -100px 0px" }}
      variants={premiumStagger}
      className="relative py-20 md:py-28 px-4 sm:px-6 max-w-5xl mx-auto text-center"
    >
      <motion.div variants={premiumFadeIn}>
        <CompactCastSection 
          castList={castList} 
          onZoomImage={setZoomedImage} 
        />
      </motion.div>
    </motion.section>
  );
}
