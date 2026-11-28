'use client';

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

interface DistributionToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (val: string) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterCategory: string;
  setFilterCategory: (val: string) => void;
  categories: string[];
  filterStatus: string;
  setFilterStatus: (val: string) => void;
}

export function DistributionToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
  searchQuery,
  setSearchQuery,
  filterCategory,
  setFilterCategory,
  categories,
  filterStatus,
  setFilterStatus,
}: DistributionToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari nama tamu undangan..."
        ariaLabel="Cari nama tamu undangan"
        clearLabel="Hapus pencarian"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 lg:flex lg:items-center shrink-0">
        <Select value={selectedEventId} onValueChange={setSelectedEventId}>
          <SelectTrigger className="w-full lg:w-52" aria-label="Pilih pementasan distribusi">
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

        <Select value={filterCategory} onValueChange={setFilterCategory}>
          <SelectTrigger className="w-full lg:w-40" aria-label="Filter kategori distribusi">
            <SelectValue placeholder="Semua Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {categories.map((c) => (
                <SelectItem key={c} value={c}>
                  {c === 'Semua' ? 'Semua Kategori' : c}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className="w-full lg:w-40" aria-label="Filter status kirim">
            <SelectValue placeholder="Semua Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="Semua">Semua Status</SelectItem>
              <SelectItem value="Sudah">Sudah Diundang</SelectItem>
              <SelectItem value="Belum">Belum Diundang</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
