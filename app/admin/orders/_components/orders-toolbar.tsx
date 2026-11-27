'use client';

import {
  ShoppingCart,
  Search,
  Download,
  X,
  Receipt,
  CheckCircle2,
  Clock,
} from 'lucide-react';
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

interface OrdersToolbarProps {
  events: EventItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filterStatus: string;
  setFilterStatus: (status: string) => void;
  onExportCSV: () => void;
  totalOrders: number;
  totalRevenue: number;
  pendingCount: number;
}

const STATUS_FILTERS = [
  { value: 'all', label: 'Semua' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'paid', label: 'Lunas' },
  { value: 'expired', label: 'Kedaluwarsa' },
  { value: 'rejected', label: 'Ditolak' },
];

export function OrdersToolbar({
  events,
  selectedEventId,
  setSelectedEventId,
  searchQuery,
  setSearchQuery,
  filterStatus,
  setFilterStatus,
  onExportCSV,
  totalOrders,
  totalRevenue,
  pendingCount,
}: OrdersToolbarProps) {
  return (
    <div className="flex flex-col gap-4">
      <AdminPageHeader
        icon={ShoppingCart}
        title="Kelola Pesanan Tiket"
        description="Verifikasi bukti pembayaran transfer dan kelola e-tiket penonton."
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={onExportCSV}
            title="Download CSV Pesanan"
            className="cursor-pointer"
          >
            <Download />
            <span>Export CSV</span>
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminMetricCard
          label="Pesanan Ditampilkan"
          value={totalOrders}
          icon={Receipt}
          tone="default"
        />
        <AdminMetricCard
          label="Pendapatan Lunas"
          value={`Rp ${totalRevenue.toLocaleString('id-ID')}`}
          icon={CheckCircle2}
          tone="success"
        />
        <AdminMetricCard
          label="Perlu Verifikasi"
          value={`${pendingCount} Pesanan`}
          icon={Clock}
          tone={pendingCount > 0 ? 'primary' : 'default'}
        />
      </div>

      <Card>
        <CardContent className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <Select value={selectedEventId} onValueChange={setSelectedEventId}>
              <SelectTrigger className="w-full sm:w-56">
                <SelectValue placeholder="Pilih Pementasan..." />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="all">Semua Pementasan</SelectItem>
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
                placeholder="Cari order #, nama pembeli, WA..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                aria-label="Cari pesanan"
                className="pl-9 pr-9"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                >
                  <X className="size-3.5" />
                </button>
              )}
            </div>
          </div>

          <Tabs value={filterStatus} onValueChange={setFilterStatus}>
            <TabsList className="w-full lg:w-auto overflow-x-auto no-scrollbar">
              {STATUS_FILTERS.map((st) => (
                <TabsTrigger key={st.value} value={st.value} className="text-xs cursor-pointer">
                  {st.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
