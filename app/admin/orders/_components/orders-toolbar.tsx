'use client';

import { Download, Receipt, CheckCircle2, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AdminSearchInput, AdminStatStrip } from '@/app/admin/_components';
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
  { value: 'all', label: 'Semua Status' },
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
      <AdminStatStrip
        ariaLabel="Statistik Pesanan"
        items={[
          { label: 'Pesanan', value: totalOrders, icon: Receipt },
          {
            label: 'Pendapatan Lunas',
            value: `Rp ${totalRevenue.toLocaleString('id-ID')}`,
            icon: CheckCircle2,
          },
          { label: 'Perlu Verifikasi', value: pendingCount, icon: Clock },
        ]}
      />

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari order #, nama pembeli, atau WA..."
          ariaLabel="Cari pesanan"
          clearLabel="Hapus kata kunci pencarian"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger
              className="w-[calc(50%-0.25rem)] sm:w-44"
              aria-label="Filter status pesanan"
            >
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_FILTERS.map((st) => (
                  <SelectItem key={st.value} value={st.value}>
                    {st.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
            <SelectTrigger
              className="w-[calc(50%-0.25rem)] sm:w-52"
              aria-label="Filter pementasan pesanan"
            >
              <SelectValue placeholder="Semua Pementasan" />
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

          <Button
            type="button"
            variant="outline"
            onClick={onExportCSV}
            title="Download CSV Pesanan"
            className="w-full sm:w-auto shrink-0 cursor-pointer"
          >
            <Download />
            <span>Export CSV</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
