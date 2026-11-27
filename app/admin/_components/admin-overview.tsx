'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  History,
  Palette,
  Send,
  Settings,
  ShoppingBag,
  Theater,
  Ticket,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { ChartAreaInteractive } from '@/components/chart-area-interactive';
import { DataTable, type DashboardOrderRow } from '@/components/data-table';
import { SectionCards } from '@/components/section-cards';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

interface OverviewInvitationRow {
  id: string;
  rsvp_status: string | null;
  checked_in: boolean | null;
  created_at?: string | null;
}

interface OverviewMerchRow {
  id: string;
  is_active: boolean | null;
  stock: number | null;
}

interface OverviewSnapshot {
  orders: DashboardOrderRow[];
  eventsCount: number;
  invitations: OverviewInvitationRow[];
  merchandise: OverviewMerchRow[];
}

const WORKFLOW_MODULES = [
  { href: '/admin/events', label: 'Kelola Pementasan', desc: 'Jadwal & lokasi pentas', icon: Theater },
  { href: '/admin/design', label: 'Studio Visual', desc: 'Poster, cast, sponsor & galeri', icon: Palette },
  { href: '/admin/tickets', label: 'Kategori Tiket', desc: 'Harga & kuota penjualan', icon: Ticket },
  { href: '/admin/merchandise', label: 'Merchandise', desc: 'Katalog produk resmi', icon: ShoppingBag },
  { href: '/admin/guests', label: 'Daftar Tamu VIP', desc: 'Database undangan khusus', icon: Users },
  { href: '/admin/distribution', label: 'Kirim Undangan', desc: 'Tautan personal & WhatsApp', icon: Send },
  { href: '/admin/rsvp', label: 'RSVP & Check-In', desc: 'Kehadiran & pemindai QR', icon: UserCheck },
  { href: '/admin/anggota', label: 'Keturunan Dekik', desc: 'Direktori anggota & kru', icon: UserCog },
  { href: '/admin/linimasa', label: 'Linimasa Sejarah', desc: 'Tonggak & histori komunitas', icon: History },
  { href: '/admin/system', label: 'Pengaturan Sistem', desc: 'Kontak, rekening & gate', icon: Settings },
];

async function fetchOverviewSnapshot(): Promise<OverviewSnapshot> {
  try {
    const [ordersRes, eventsRes, invRes, merchRes] = await Promise.all([
      supabase
        .from('orders')
        .select(
          'id, order_number, buyer_name, total_amount, payment_status, payment_proof_url, created_at, events ( title )'
        )
        .order('created_at', { ascending: false }),
      supabase.from('events').select('id', { count: 'exact', head: true }),
      supabase.from('invitations').select('id, rsvp_status, checked_in, created_at'),
      supabase.from('merchandise').select('id, is_active, stock'),
    ]);

    return {
      orders: (ordersRes.data as unknown as DashboardOrderRow[]) || [],
      eventsCount: typeof eventsRes.count === 'number' ? eventsRes.count : 0,
      invitations: (invRes.data as OverviewInvitationRow[]) || [],
      merchandise: (merchRes.data as OverviewMerchRow[]) || [],
    };
  } catch (err) {
    console.error('[AdminOverview] Failed to load dashboard metrics:', err);
    return {
      orders: [],
      eventsCount: 0,
      invitations: [],
      merchandise: [],
    };
  }
}

export function AdminOverview() {
  const [loading, setLoading] = useState(true);
  const [orders, setOrders] = useState<DashboardOrderRow[]>([]);
  const [eventsCount, setEventsCount] = useState(0);
  const [invitations, setInvitations] = useState<OverviewInvitationRow[]>([]);
  const [merchandise, setMerchandise] = useState<OverviewMerchRow[]>([]);

  useEffect(() => {
    let active = true;
    const load = () => {
      void fetchOverviewSnapshot().then((snapshot) => {
        if (!active) return;
        setOrders(snapshot.orders);
        setEventsCount(snapshot.eventsCount);
        setInvitations(snapshot.invitations);
        setMerchandise(snapshot.merchandise);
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
  const proofUploadedCount = pendingOrders.filter((o) =>
    Boolean(o.payment_proof_url)
  ).length;
  const paidOrders = orders.filter((o) => o.payment_status === 'paid');
  const totalRevenue = paidOrders.reduce(
    (sum, o) => sum + (Number(o.total_amount) || 0),
    0
  );

  const attendingVip = invitations.filter(
    (inv) => inv.rsvp_status === 'attending'
  ).length;
  const checkedInVip = invitations.filter((inv) => Boolean(inv.checked_in)).length;

  const activeMerch = merchandise.filter((m) => m.is_active !== false).length;
  const outOfStockMerch = merchandise.filter(
    (m) => m.is_active !== false && (m.stock ?? 0) <= 0
  ).length;

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6 -mx-4 lg:-mx-6">
      <SectionCards
        pendingOrdersCount={pendingOrders.length}
        proofUploadedCount={proofUploadedCount}
        paidOrdersCount={paidOrders.length}
        totalRevenue={totalRevenue}
        attendingVip={attendingVip}
        totalInvitations={invitations.length}
        checkedInVip={checkedInVip}
        eventsCount={eventsCount}
        activeMerchCount={activeMerch}
        outOfStockMerchCount={outOfStockMerch}
      />

      <div className="px-4 lg:px-6">
        <ChartAreaInteractive orders={orders} invitations={invitations} />
      </div>

      <DataTable data={orders} loading={loading} />

      <div className="px-4 lg:px-6">
        <Card>
          <CardHeader>
            <CardTitle>Akses Modul Administrasi</CardTitle>
            <CardDescription>
              Navigasi cepat ke seluruh alur persiapan pementasan, penjualan, dan undangan VIP.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {WORKFLOW_MODULES.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center justify-between gap-3 rounded-lg border bg-muted/20 p-3 transition-colors hover:bg-accent hover:border-border"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-md border border-primary-border bg-primary-soft text-primary-content">
                    <item.icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground truncate">
                      {item.label}
                    </p>
                    <p className="text-micro text-muted-foreground truncate">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
