'use client';

import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminSearchInput } from '@/app/admin/_components';

interface AnggotaToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  selectedGeneration: string;
  setSelectedGeneration: (val: string) => void;
  availableGenerations: number[];
  hasUnassigned?: boolean;
  onAddMember: () => void;
}

export function AnggotaToolbar({
  searchQuery,
  setSearchQuery,
  selectedGeneration,
  setSelectedGeneration,
  availableGenerations,
  hasUnassigned = false,
  onAddMember,
}: AnggotaToolbarProps) {
  return (
    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari nama, jabatan struktural, atau keturunan..."
        ariaLabel="Cari anggota"
        clearLabel="Hapus pencarian anggota"
      />

      <div className="flex items-center gap-2">
        <Select value={selectedGeneration} onValueChange={setSelectedGeneration}>
          <SelectTrigger
            className="flex-1 sm:w-48"
            aria-label="Filter keturunan anggota"
          >
            <SelectValue placeholder="Semua Keturunan" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Semua Keturunan</SelectItem>
            {availableGenerations.map((gen) => (
              <SelectItem key={gen} value={String(gen)}>
                Keturunan {gen}
              </SelectItem>
            ))}
            {hasUnassigned && (
              <SelectItem value="unassigned">Belum Ditentukan</SelectItem>
            )}
          </SelectContent>
        </Select>

        <Button type="button" onClick={onAddMember} className="shrink-0 cursor-pointer">
          <Plus />
          <span>Tambah Anggota</span>
        </Button>
      </div>
    </div>
  );
}
