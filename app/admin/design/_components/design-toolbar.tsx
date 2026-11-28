'use client';

import { Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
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
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
      <Select
        value={selectedEventId}
        onValueChange={setSelectedEventId}
      >
        <SelectTrigger className="w-full sm:w-72" aria-label="Pilih pementasan desain">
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
    </div>
  );
}
