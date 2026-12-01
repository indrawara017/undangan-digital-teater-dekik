'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AdminSearchInput } from '@/app/admin/_components';

interface EventsToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onAddEvent: () => void;
}

export function EventsToolbar({
  searchQuery,
  setSearchQuery,
  onAddEvent,
}: EventsToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari judul pementasan, karya, atau lokasi..."
        ariaLabel="Cari pementasan"
        clearLabel="Hapus pencarian pementasan"
      />

      <Button type="button" onClick={onAddEvent} className="shrink-0 cursor-pointer">
        <Plus />
        <span>Tambah Pementasan</span>
      </Button>
    </div>
  );
}
