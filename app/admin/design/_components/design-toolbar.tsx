'use client';

import { Eye, Palette } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminPageHeader } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';

interface DesignToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
}

export function DesignToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
}: DesignToolbarProps) {
  return (
    <AdminPageHeader
      icon={Palette}
      title="Studio Visual & Audio Pementasan"
      description="Atur aset undangan digital, poster, soundtrack, pemeran, sponsor, dan dokumentasi galeri."
      actions={
        <>
          <Select
            value={selectedEventId || undefined}
            onValueChange={setSelectedEventId}
          >
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Pilih Pementasan..." />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {events.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id}>
                    {ev.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {selectedEventId && (
            <Button
              type="button"
              variant="outline"
              onClick={() => window.open(`/preview?event=${selectedEventId}`, '_blank')}
              className="shrink-0 cursor-pointer"
            >
              <Eye />
              <span>Preview Undangan</span>
            </Button>
          )}
        </>
      }
    />
  );
}
