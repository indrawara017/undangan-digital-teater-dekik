'use client';

import {
  ArrowLeft,
  Edit2,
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
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatEventAdminDateTime } from '@/lib/public-events';
import type { EventItem } from '@/lib/types';

interface EventsStudioPanelProps {
  event: EventItem;
  onBack: () => void;
  onEditEvent: (ev: EventItem) => void;
  onRefresh: () => void;
}

export function EventsStudioPanel({
  event,
  onBack,
  onEditEvent,
  onRefresh,
}: EventsStudioPanelProps) {
  return (
    <div className="flex flex-col gap-5 pb-10">
      <Card className="p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onBack}
              className="shrink-0 cursor-pointer"
            >
              <ArrowLeft />
              <span>Kembali</span>
            </Button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-semibold text-foreground truncate">
                {event.title}
              </h2>
              <p className="text-xs text-muted-foreground truncate">
                {formatEventAdminDateTime(event.date, event.status)}
                {event.location ? ` · ${event.location}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onEditEvent(event)}
              className="cursor-pointer"
            >
              <Edit2 />
              <span>Edit Info</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => window.open(`/undangan/preview?event=${event.id}`, '_blank', 'noopener,noreferrer')}
              className="cursor-pointer"
            >
              <Eye />
              <span>Preview Undangan</span>
            </Button>
          </div>
        </div>
      </Card>

      <Tabs defaultValue="visual" className="w-full gap-4">
        <TabsList className="w-full justify-start overflow-x-auto h-auto flex-wrap sm:flex-nowrap gap-1 p-1">
          <TabsTrigger value="visual" className="px-3 py-1.5 text-xs sm:text-sm cursor-pointer">
            <ImageIcon />
            <span>Aset Visual</span>
          </TabsTrigger>
          <TabsTrigger value="audio" className="px-3 py-1.5 text-xs sm:text-sm cursor-pointer">
            <Music />
            <span>Audio</span>
          </TabsTrigger>
          <TabsTrigger value="cast" className="px-3 py-1.5 text-xs sm:text-sm cursor-pointer">
            <Users />
            <span>Pemeran &amp; Tim</span>
          </TabsTrigger>
          <TabsTrigger value="branding" className="px-3 py-1.5 text-xs sm:text-sm cursor-pointer">
            <Layers />
            <span>Logo &amp; Sponsor</span>
          </TabsTrigger>
          <TabsTrigger value="gallery" className="px-3 py-1.5 text-xs sm:text-sm cursor-pointer">
            <Images />
            <span>Galeri</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visual">
          <DesignMainAssets key={event.id} selectedEventId={event.id} />
        </TabsContent>

        <TabsContent value="audio">
          <DesignAudioAssets
            key={event.id}
            selectedEvent={event}
            fetchData={onRefresh}
          />
        </TabsContent>

        <TabsContent value="cast">
          <DesignCastAssigner eventId={event.id} />
        </TabsContent>

        <TabsContent value="branding">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <DesignLogos eventId={event.id} />
            <DesignSponsors eventId={event.id} />
          </div>
        </TabsContent>

        <TabsContent value="gallery">
          <DesignGallery eventId={event.id} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
