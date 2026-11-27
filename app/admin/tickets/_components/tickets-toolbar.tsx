'use client';

import { Plus, Ticket } from 'lucide-react';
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

interface TicketsToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  onAddTier: () => void;
  totalTiers: number;
}

export function TicketsToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
  onAddTier,
  totalTiers,
}: TicketsToolbarProps) {
  return (
    <AdminPageHeader
      icon={Ticket}
      title="Kategori Tiket Pementasan"
      badgeText={`${totalTiers} Kategori`}
      description="Atur harga, kuota kursi, batas per pesanan, dan status penjualan tiket."
      actions={
        <>
          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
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

          <Button
            type="button"
            onClick={onAddTier}
            disabled={!selectedEventId}
            className="shrink-0 cursor-pointer"
          >
            <Plus />
            <span>Tambah Tiket</span>
          </Button>
        </>
      }
    />
  );
}
