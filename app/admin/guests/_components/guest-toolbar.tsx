'use client';

import { Search, Plus, X, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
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
import { AdminPageHeader } from '@/app/admin/_components';
import type { GuestItem } from '@/lib/types';

interface GuestToolbarProps {
  guests: GuestItem[];
  filterCategory: string | null;
  setFilterCategory: (val: string | null) => void;
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  onAddGuest: () => void;
}

export function GuestToolbar({
  guests,
  filterCategory,
  setFilterCategory,
  searchQuery,
  setSearchQuery,
  onAddGuest,
}: GuestToolbarProps) {
  return (
    <div className="flex flex-col gap-4">
      <AdminPageHeader
        icon={Users}
        title="Daftar Tamu Undangan"
        badgeText={`${guests.length} Tamu`}
        description="Kelola database tamu VIP alumni dan kolega teater beserta nomor WhatsApp."
        actions={
          <Button type="button" onClick={onAddGuest} className="cursor-pointer">
            <Plus />
            <span>Tambah Tamu</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Cari nama tamu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari nama tamu"
              className="pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian tamu"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>

          <Select
            value={filterCategory || '__all__'}
            onValueChange={(val) => setFilterCategory(val === '__all__' ? null : val)}
          >
            <SelectTrigger className="w-full sm:w-52">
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
        </CardContent>
      </Card>
    </div>
  );
}
