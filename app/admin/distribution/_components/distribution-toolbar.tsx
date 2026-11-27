'use client';

import { Search, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface DistributionToolbarProps {
  displayedCount: number;
  invitedCount: number;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  filterCategory: string;
  setFilterCategory: (val: string) => void;
  categories: string[];
  filterStatus: string;
  setFilterStatus: (val: string) => void;
}

export function DistributionToolbar({
  displayedCount,
  invitedCount,
  searchQuery,
  setSearchQuery,
  filterCategory,
  setFilterCategory,
  categories,
  filterStatus,
  setFilterStatus,
}: DistributionToolbarProps) {
  return (
    <Card>
      <CardContent className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
          <Input
            type="text"
            placeholder="Cari nama tamu undangan..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Cari nama tamu undangan"
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Hapus pencarian"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
              title="Hapus pencarian"
            >
              <X className="size-3.5" />
            </button>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full lg:w-auto">
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-full sm:w-44">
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
            <SelectTrigger className="w-full sm:w-44">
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

          <div className="flex items-center justify-center gap-1.5 px-3.5 rounded-lg border bg-muted/30 text-xs text-muted-foreground whitespace-nowrap h-8 shrink-0 tabular-nums">
            <span>Tampil:</span>
            <strong className="text-foreground font-semibold">{displayedCount}</strong>
            <span>•</span>
            <span>Terkirim:</span>
            <strong className="text-success font-semibold">{invitedCount}</strong>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
