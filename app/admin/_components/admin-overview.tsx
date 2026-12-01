'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  Eye,
  Receipt,
  Search,
  Theater,
  Users,
  Wallet,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useIsMobile } from '@/hooks/use-mobile';
import { ChartAreaInteractive } from '@/components/chart-area-interactive';
import type { DashboardOrderRow } from '@/components/data-table';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AdminEmptyState,
  AdminSearchInput,
  AdminStatStrip,
} from '@/app/admin/_components';

interface OverviewInvitationRow {
  id: string;
  rsvp_status: string | null;
  checked_in: boolean | null;
  created_at?: string | null;
}

interface OverviewSnapshot {
  orders: DashboardOrderRow[];
  eventsCount: number;
  invitations: OverviewInvitationRow[];
}

const PAGE_SIZE = 8;

const STATUS_OPTIONS = [
  { value: 'all', label: 'Semua Status' },
  { value: 'pending', label: 'Menunggu' },
  { value: 'paid', label: 'Lunas' },
  { value: 'expired', label: 'Kedaluwarsa' },
  { value: 'rejected', label: 'Ditolak' },
];

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
}

function getEventTitle(eventsData: DashboardOrderRow['events']): string {
  if (!eventsData) return 'Pementasan';
  return Array.isArray(eventsData)
    ? eventsData[0]?.title || 'Pementasan'
    : eventsData.title || 'Pementasan';
}

function OrderPreviewDrawer({
  order,
  trigger,
}: {
  order: DashboardOrderRow;
  trigger: React.ReactNode;
}) {
  const isMobile = useIsMobile();
  const eventTitle = getEventTitle(order.events);

  return (
    <Drawer direction={isMobile ? 'bottom' : 'right'}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle className="font-mono">{order.order_number}</DrawerTitle>
          <DrawerDescription>
            {eventTitle} &bull;{' '}
            {new Date(order.created_at).toLocaleString('id-ID', {
              dateStyle: 'medium',
              timeStyle: 'short',
            })}
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          <div className="rounded-lg border p-3.5 space-y-2 bg-muted/30">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Nama Pembeli</span>
              <span className="font-medium text-foreground">{order.buyer_name}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Total Bayar</span>
              <span className="font-mono font-semibold tabular-nums">
                {formatRupiah(Number(order.total_amount) || 0)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Status</span>
              <StatusBadge status={order.payment_status} />
            </div>
          </div>

          <Separator />

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">
                Bukti Pembayaran
              </span>
              {order.payment_proof_url && (
                <a
                  href={order.payment_proof_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-primary-content hover:underline"
                >
                  Buka Asli
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>
            {order.payment_proof_url ? (
              <div className="overflow-hidden rounded-lg border bg-background">
                <img
                  src={order.payment_proof_url}
                  alt={`Bukti ${order.order_number}`}
                  className="max-h-64 w-full object-contain"
                />
              </div>
            ) : (
              <div className="rounded-lg border border-dashed py-8 text-center text-xs text-muted-foreground">
                Pembeli belum mengunggah bukti transfer.
              </div>
            )}
          </div>
        </div>
        <DrawerFooter>
          <Button asChild>
            <Link href="/admin/orders">
              <span>Verifikasi di Modul Pesanan</span>
              <ArrowRight />
            </Link>
          </Button>
          <DrawerClose asChild>
            <Button variant="outline">Tutup</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

async function fetchOverviewSnapshot(): Promise<OverviewSnapshot> {
  try {
    const [ordersRes, eventsRes, invRes] = await Promise.all([
      supabase
        .from('orders')
        .select(
          'id, order_number, buyer_name, total_amount, payment_status, payment_proof_url, created_at, events ( title )',
        )
        .order('created_at', { ascending: false }),
      supabase.from('events').select('id', { count: 'exact', head: true }),
      supabase.from('invitations').select('id, rsvp_status, checked_in, created_at'),
    ]);

    return {
      orders: (ordersRes.data as unknown as DashboardOrderRow[]) || [],
      eventsCount: typeof eventsRes.count === 'number' ? eventsRes.count : 0,
      invitations: (invRes.data as OverviewInvitationRow[]) || [],
    };
  } catch (err) {
    console.error('[AdminOverview] Failed to load dashboard metrics:', err);
    return {
      orders: [],
      eventsCount: 0,
      invitations: [],
    };
  }
}

export function AdminOverview() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<DashboardOrderRow[]>([]);
  const [eventsCount, setEventsCount] = useState(0);
  const [invitations, setInvitations] = useState<OverviewInvitationRow[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    let active = true;
    const load = () => {
      void fetchOverviewSnapshot().then((snapshot) => {
        if (!active) return;
        setOrders(snapshot.orders);
        setEventsCount(snapshot.eventsCount);
        setInvitations(snapshot.invitations);
        setLoading(false);
      });
    };

    load();
    window.addEventListener('admin:refresh-overview', load);
    return () => {
      active = false;
      window.removeEventListener('admin:refresh-overview', load);
    };
  }, []);

  const pendingOrders = orders.filter((o) => o.payment_status === 'pending');
  const paidOrders = orders.filter((o) => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce(
    (sum, o) => sum + (Number(o.total_amount) || 0),
    0,
  );
  const attendingGuests = invitations.filter(
    (inv) => inv.rsvp_status === 'attending',
  ).length;
  const unrespondedInvitations = invitations.filter(
    (inv) => !inv.rsvp_status || inv.rsvp_status === 'pending',
  );

  const q = searchQuery.toLowerCase().trim();
  const filteredOrders = orders.filter((order) => {
    if (statusFilter !== 'all' && order.payment_status !== statusFilter) {
      return false;
    }
    if (!q) return true;
    const eventTitle = getEventTitle(order.events).toLowerCase();
    return (
      order.order_number.toLowerCase().includes(q) ||
      order.buyer_name.toLowerCase().includes(q) ||
      eventTitle.includes(q)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedOrders = filteredOrders.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Dasbor"
        items={[
          { label: 'Antrean Verifikasi', value: pendingOrders.length, icon: Clock },
          { label: 'Pendapatan Lunas', value: formatRupiah(totalRevenue), icon: Wallet },
          {
            label: 'Konfirmasi Tamu',
            value: `${attendingGuests}/${invitations.length}`,
            icon: Users,
          },
          { label: 'Pementasan', value: eventsCount, icon: Theater },
        ]}
      />

      {/* Antrean Tindakan Prioritas */}
      <section
        aria-label="Antrean Tindakan"
        className="grid grid-cols-1 md:grid-cols-2 gap-3"
      >
        <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-warning-border/60 bg-warning-soft/20">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Clock className="size-4 text-warning shrink-0" />
              <p className="text-sm font-semibold text-foreground">
                {pendingOrders.length} Pesanan Menunggu Verifikasi
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {pendingOrders.length > 0
                ? 'Segera periksa bukti transfer agar E-Tiket pembeli dapat terbit.'
                : 'Semua pesanan tiket saat ini sudah selesai diproses.'}
            </p>
          </div>
          <Button asChild size="sm" variant={pendingOrders.length > 0 ? 'default' : 'outline'} className="shrink-0 min-h-10">
            <Link href="/admin/orders">
              <span>Verifikasi Pesanan</span>
              <ArrowRight />
            </Link>
          </Button>
        </Card>

        <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <div className="flex items-center gap-2">
              <Users className="size-4 text-primary shrink-0" />
              <p className="text-sm font-semibold text-foreground">
                {unrespondedInvitations.length} Tamu Belum Konfirmasi RSVP
              </p>
            </div>
            <p className="text-xs text-muted-foreground">
              {unrespondedInvitations.length > 0
                ? 'Pantau kehadiran tamu undangan VIP atau kirim pengingat distribusi.'
                : 'Seluruh tamu undangan yang tercatat sudah memberikan konfirmasi.'}
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="shrink-0 min-h-10">
            <Link href="/admin/rsvp">
              <span>Pantau RSVP</span>
              <ArrowRight />
            </Link>
          </Button>
        </Card>
      </section>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          placeholder="Cari order #, nama pembeli, atau pementasan..."
          ariaLabel="Cari transaksi dasbor"
          clearLabel="Hapus pencarian dasbor"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger
              className="w-[calc(50%-0.25rem)] sm:w-44"
              aria-label="Filter status dasbor"
            >
              <SelectValue placeholder="Semua Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          <Button
            asChild
            variant="outline"
            className="w-[calc(50%-0.25rem)] sm:w-auto shrink-0 cursor-pointer"
          >
            <Link href="/admin/orders">
              <span>Semua Pesanan</span>
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden py-0">
        {loading ? (
          <p className="p-8 text-xs text-muted-foreground text-center">
            Memuat transaksi terbaru...
          </p>
        ) : orders.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={Receipt}
              title="Belum Ada Transaksi"
              description="Pesanan tiket yang masuk dari katalog publik akan tampil di sini secara otomatis."
            />
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={Search}
              title="Transaksi Tidak Ditemukan"
              description={
                searchQuery
                  ? `Tidak ada transaksi yang cocok dengan "${searchQuery}".`
                  : 'Tidak ada transaksi pada status yang dipilih.'
              }
              actionLabel="Reset Filter"
              onAction={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setCurrentPage(1);
              }}
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Order #
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Pembeli
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Pementasan
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Total
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Status
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Tanggal
                    </TableHead>
                    <TableHead className="px-5 text-right w-20 text-micro uppercase tracking-wider">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="px-5 py-3.5">
                        <OrderPreviewDrawer
                          order={order}
                          trigger={
                            <Button
                              type="button"
                              variant="link"
                              className="h-auto px-0 font-mono font-semibold text-foreground cursor-pointer"
                            >
                              {order.order_number}
                            </Button>
                          }
                        />
                      </TableCell>
                      <TableCell className="px-5 py-3.5 font-medium text-foreground">
                        {order.buyer_name}
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-muted-foreground">
                        {getEventTitle(order.events)}
                      </TableCell>
                      <TableCell className="px-5 py-3.5 font-mono tabular-nums">
                        {formatRupiah(Number(order.total_amount) || 0)}
                      </TableCell>
                      <TableCell className="px-5 py-3.5">
                        <StatusBadge status={order.payment_status} />
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-xs text-muted-foreground tabular-nums">
                        {new Date(order.created_at).toLocaleDateString('id-ID', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-right">
                        <OrderPreviewDrawer
                          order={order}
                          trigger={
                            <Button
                              type="button"
                              variant="outline"
                              size="icon-sm"
                              aria-label={`Detail ${order.order_number}`}
                              title="Lihat Detail"
                              className="cursor-pointer"
                            >
                              <Eye />
                            </Button>
                          }
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y">
              {paginatedOrders.map((order) => (
                <div
                  key={order.id}
                  className="p-4 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-sm font-semibold text-foreground">
                        {order.order_number}
                      </span>
                      <StatusBadge status={order.payment_status} />
                    </div>
                    <p className="text-xs font-medium text-foreground truncate">
                      {order.buyer_name} &bull; {getEventTitle(order.events)}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono tabular-nums">
                      {formatRupiah(Number(order.total_amount) || 0)}
                    </p>
                  </div>

                  <OrderPreviewDrawer
                    order={order}
                    trigger={
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        aria-label={`Detail ${order.order_number}`}
                        className="shrink-0 cursor-pointer"
                      >
                        <Eye />
                      </Button>
                    }
                  />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t px-5 py-3 text-xs text-muted-foreground">
                <span className="tabular-nums">
                  Halaman {safePage} dari {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={safePage <= 1}
                    aria-label="Halaman sebelumnya"
                    className="cursor-pointer"
                  >
                    <ChevronLeft />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={safePage >= totalPages}
                    aria-label="Halaman berikutnya"
                    className="cursor-pointer"
                  >
                    <ChevronRight />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      <ChartAreaInteractive orders={orders} invitations={invitations} />
    </div>
  );
}
