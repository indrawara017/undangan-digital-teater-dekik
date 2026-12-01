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
import { DEFAULT_MERCH_CATEGORIES } from '@/lib/merchandise';
import type { EventItem } from '@/lib/types';

export const MERCH_CATEGORIES = ['Semua Kategori', ...DEFAULT_MERCH_CATEGORIES];

interface MerchandiseToolbarProps {
  events: EventItem[];
  categories?: string[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onAddProduct: () => void;
}

export function MerchandiseToolbar({
  events,
  categories,
  selectedEventId,
  setSelectedEventId,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  onAddProduct,
}: MerchandiseToolbarProps) {
  const categoryItems = ['Semua Kategori', ...(categories ?? DEFAULT_MERCH_CATEGORIES)];
  return (
    <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
      <AdminSearchInput
        value={searchQuery}
        onChange={setSearchQuery}
        placeholder="Cari nama merchandise atau kategori..."
        ariaLabel="Cari merchandise"
        clearLabel="Hapus pencarian merchandise"
      />

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        <Select value={selectedCategory} onValueChange={setSelectedCategory}>
          <SelectTrigger
            className="w-[calc(50%-0.25rem)] sm:w-44"
            aria-label="Filter kategori merchandise"
          >
            <SelectValue placeholder="Semua Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {categoryItems.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>

        <Select value={selectedEventId} onValueChange={setSelectedEventId}>
          <SelectTrigger
            className="w-[calc(50%-0.25rem)] sm:w-52"
            aria-label="Filter pementasan merchandise"
          >
            <SelectValue placeholder="Pilih Pementasan..." />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="all">Semua Pementasan &amp; Umum</SelectItem>
              <SelectItem value="general">Merchandise Umum Dekik</SelectItem>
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
          onClick={onAddProduct}
          className="w-full sm:w-auto shrink-0 cursor-pointer"
        >
          <Plus />
          <span>Tambah Produk</span>
        </Button>
      </div>
    </div>
  );
}
