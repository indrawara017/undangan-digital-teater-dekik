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

interface GuestToolbarProps {
  filterCategory: string | null;
  setFilterCategory: (val: string | null) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onAddGuest: () => void;
}

export function GuestToolbar({
  filterCategory,
  setFilterCategory,
  searchQuery,
  setSearchQuery,
  onAddGuest,
}: GuestToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari nama tamu..."
        ariaLabel="Cari nama tamu"
        clearLabel="Hapus pencarian tamu"
      />

      <div className="flex items-center gap-2 shrink-0">
        <Select
          value={filterCategory || '__all__'}
          onValueChange={(val) => setFilterCategory(val === '__all__' ? null : val)}
        >
          <SelectTrigger className="flex-1 sm:w-44" aria-label="Filter kategori tamu">
            <SelectValue placeholder="Semua Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="__all__">Semua Kategori</SelectItem>
              <SelectItem value="Alumni">Alumni</SelectItem>
              <SelectItem value="Teater">Teater</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>

        <Button type="button" onClick={onAddGuest} className="shrink-0 cursor-pointer">
          <Plus />
          <span>Tambah Tamu</span>
        </Button>
      </div>
    </div>
  );
}
