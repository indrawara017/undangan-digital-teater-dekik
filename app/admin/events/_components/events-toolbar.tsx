'use client';

import { Plus, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminPageHeader } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';

interface EventsToolbarProps {
  events: EventItem[];
  onAddEvent: () => void;
}

export function EventsToolbar({ events, onAddEvent }: EventsToolbarProps) {
  return (
    <AdminPageHeader
      icon={Calendar}
      title="Jadwal Pementasan"
      badgeText={`${events.length} Pementasan`}
      description="Kelola pementasan, jadwal tampil, lokasi acara, dan tautan media."
      actions={
        <Button type="button" onClick={onAddEvent} className="cursor-pointer">
          <Plus />
          <span>Tambah Pementasan</span>
        </Button>
      }
    />
  );
}
