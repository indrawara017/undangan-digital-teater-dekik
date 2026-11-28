'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminSearchInput } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';

interface TicketsToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onAddTier: () => void;
}

export function TicketsToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
  searchQuery,
  setSearchQuery,
  onAddTier,
}: TicketsToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari kategori tiket atau benefit..."
        ariaLabel="Cari kategori tiket"
        clearLabel="Hapus pencarian tiket"
      />

      <div className="flex items-center gap-2 shrink-0">
        <Select value={selectedEventId} onValueChange={setSelectedEventId}>
          <SelectTrigger className="flex-1 sm:w-56" aria-label="Pilih pementasan tiket">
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

        <Button
          type="button"
          onClick={onAddTier}
          disabled={!selectedEventId}
          className="shrink-0 cursor-pointer"
        >
          <Plus />
          <span>Tambah Tiket</span>
        </Button>
      </div>
    </div>
  );
}
