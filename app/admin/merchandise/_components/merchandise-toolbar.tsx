'use client';

import { ShoppingBag, Plus, Search, X, Package, Boxes } from 'lucide-react';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AdminMetricCard, AdminPageHeader } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';

export const MERCH_CATEGORIES = [
  'Semua Kategori',
  'Kaos & Pakaian',
  'Totebag & Tas',
  'Buku & Naskah',
  'Aksesoris & Pin',
  'Paket Bundling',
  'Lainnya',
];

interface MerchandiseToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  onAddProduct: () => void;
  totalProducts: number;
  totalStock: number;
}

export function MerchandiseToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
  selectedCategory,
  setSelectedCategory,
  searchQuery,
  setSearchQuery,
  onAddProduct,
  totalProducts,
  totalStock,
}: MerchandiseToolbarProps) {
  return (
    <div className="flex flex-col gap-4">
      <AdminPageHeader
        icon={ShoppingBag}
        title="Merchandise Resmi Teater"
        description="Kelola katalog produk, kaos pementasan, buku naskah, dan suvenir teater."
        actions={
          <Button type="button" onClick={onAddProduct} className="cursor-pointer">
            <Plus />
            <span>Tambah Produk</span>
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4">
        <AdminMetricCard label="Total Produk" value={totalProducts} icon={Package} tone="primary" />
        <AdminMetricCard label="Total Stok" value={`${totalStock} pcs`} icon={Boxes} tone="success" />
      </div>

      <Card>
        <CardContent className="flex flex-col gap-3 pt-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger className="w-full sm:w-64">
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

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
              <Input
                type="text"
                placeholder="Cari nama merchandise, kategori..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Cari merchandise"
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus pencarian merchandise"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <Tabs value={selectedCategory} onValueChange={setSelectedCategory}>
            <TabsList className="w-full justify-start overflow-x-auto no-scrollbar">
              {MERCH_CATEGORIES.map((cat) => (
                <TabsTrigger key={cat} value={cat} className="text-xs cursor-pointer shrink-0">
                  {cat}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
