'use client';

import type { ReactNode } from 'react';
import {
  Eye,
  ImageIcon,
  Images,
  Layers,
  Music,
  Users,
} from 'lucide-react';
import { DesignAudioAssets } from './design-audio-assets';
import { DesignCastAssigner } from './design-cast-assigner';
import { DesignGallery } from './design-gallery';
import { DesignLogos } from './design-logos';
import { DesignMainAssets } from './design-main-assets';
import { DesignSponsors } from './design-sponsors';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  getReferenceTimestamp,
  isPublicEventCompleted,
} from '@/lib/public-events';
import type { EventItem } from '@/lib/types';

interface EventsStudioPanelProps {
  event: EventItem;
  onBack: () => void;
  onEditEvent: (ev: EventItem) => void;
  onRefresh: () => void;
}

function StudioSection({
  id,
  icon: Icon,
  title,
  children,
}: {
  id: string;
  icon: typeof ImageIcon;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-lg border bg-muted/40 text-foreground flex items-center justify-center shrink-0">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0">
          <h3 className="text-sm sm:text-base font-semibold text-foreground leading-tight">
            {title}
          </h3>
        </div>
      </div>
      {children}
    </section>
  );
}

export function EventsStudioPanel({
  event,
  onRefresh,
}: EventsStudioPanelProps) {
  const completed = isPublicEventCompleted(event, getReferenceTimestamp());

  return (
    <div className="flex flex-col gap-6 sm:gap-7 pb-12">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <h2 className="text-base sm:text-lg font-semibold text-foreground break-words">
              {event.title}
            </h2>
            <Badge
              variant={completed ? 'secondary' : 'default'}
              className="text-[11px] font-medium shrink-0"
            >
              {completed ? 'Sudah Selesai' : 'Akan Dimulai'}
            </Badge>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() =>
              window.open(`/undangan/preview?event=${event.id}`, '_blank', 'noopener,noreferrer')
            }
            className="w-full sm:w-auto shrink-0 cursor-pointer"
          >
            <Eye />
            <span>Preview Undangan</span>
          </Button>
        </div>
      </Card>

      {/* 1. Aset Visual Utama */}
      <StudioSection
        id="studio-visual"
        icon={ImageIcon}
        title="Aset Visual Utama"
      >
        <Card className="p-4 sm:p-5">
          <DesignMainAssets key={event.id} selectedEventId={event.id} />
        </Card>
      </StudioSection>

      {/* 2. Audio & Soundtrack */}
      <StudioSection
        id="studio-audio"
        icon={Music}
        title="Audio & Soundtrack"
      >
        <DesignAudioAssets
          key={event.id}
          selectedEvent={event}
          fetchData={onRefresh}
        />
      </StudioSection>

      {/* 3. Pemeran & Tim Produksi */}
      <StudioSection
        id="studio-cast"
        icon={Users}
        title="Pemeran & Tim Produksi"
      >
        <DesignCastAssigner eventId={event.id} />
      </StudioSection>

      {/* 4. Logo Kolaborasi & Sponsor */}
      <StudioSection
        id="studio-branding"
        icon={Layers}
        title="Logo Kolaborasi & Sponsor"
      >
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-5 items-start">
          <DesignLogos eventId={event.id} />
          <DesignSponsors eventId={event.id} />
        </div>
      </StudioSection>

      {/* 5. Galeri Dokumentasi */}
      <StudioSection
        id="studio-gallery"
        icon={Images}
        title="Galeri Dokumentasi"
      >
        <DesignGallery eventId={event.id} />
      </StudioSection>
    </div>
  );
}
