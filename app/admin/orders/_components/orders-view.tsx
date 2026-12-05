'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import type { EventItem } from '@/lib/types';
import { getPaymentMethodLabel } from '@/lib/payment';
import { PAGINATION_LIMITS } from '@/lib/config/limits';
import { applyQueryRange } from '@/lib/pagination';
import { AdminPagination } from '@/app/admin/_components';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import { OrdersToolbar } from './orders-toolbar';
import { OrdersList } from './orders-list';
import { OrdersModal, type OrderDetail } from './orders-modal';

export function OrdersView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [orders, setOrders] = useState<OrderDetail[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');

  const handleSelectEvent = (val: string) => {
    setSelectedEventId(val);
    setPage(1);
  };

  const selectedEvent =
    selectedEventId !== 'all'
      ? events.find((ev) => ev.id === selectedEventId)
      : undefined;

  useAdminBreadcrumb(
    selectedEvent
      ? {
          parentOnClick: () => handleSelectEvent('all'),
          trail: [{ label: selectedEvent.title }],
        }
      : null,
  );
  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setPage(1);
  };
  const handleFilterStatus = (val: string) => {
    setFilterStatus(val);
    setPage(1);
  };

  const [selectedOrder, setSelectedOrder] = useState<OrderDetail | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const fetchEvents = async () => {
      const { data } = await supabase
        .from('events')
        .select('id, title, date')
        .order('created_at', { ascending: false });

      if (data) {
        setEvents(data as EventItem[]);
      }
    };

    void fetchEvents();
  }, []);

  const queryOrders = useCallback(async (): Promise<{ rows: OrderDetail[]; count: number }> => {
    let query = supabase
      .from('orders')
      .select(
        `
        id,
        order_number,
        event_id,
        buyer_name,
        buyer_email,
        buyer_phone,
        total_amount,
        payment_method,
        payment_status,
        payment_proof_url,
        expires_at,
        paid_at,
        rejected_reason,
        created_at,
        events (
          id,
          title,
          date
        ),
        tickets (
          id,
          ticket_code,
          qr_code_hash,
          attendee_name,
          is_checked_in,
          checked_in_at,
          ticket_tiers (
            id,
            name,
            price
          )
        )
      `,
        { count: 'exact' },
      )
      .order('created_at', { ascending: false });

    if (selectedEventId !== 'all' && typeof query.eq === 'function') {
      query = query.eq('event_id', selectedEventId);
    }

    if (filterStatus !== 'all' && typeof query.eq === 'function') {
      query = query.eq('payment_status', filterStatus);
    }

    const trimmedSearch = searchQuery.trim().replace(/[,%()]/g, '');
    if (trimmedSearch && typeof query.or === 'function') {
      query = query.or(
        `order_number.ilike.%${trimmedSearch}%,buyer_name.ilike.%${trimmedSearch}%,buyer_phone.ilike.%${trimmedSearch}%,buyer_email.ilike.%${trimmedSearch}%`,
      );
    }

    const rangedQuery = applyQueryRange(query, page, PAGINATION_LIMITS.adminPageSize);
    const { data, error, count } = await rangedQuery;
    if (error) throw error;
    const rows = (data as unknown as OrderDetail[]) || [];
    return {
      rows,
      count: typeof count === 'number' ? count : rows.length,
    };
  }, [selectedEventId, filterStatus, searchQuery, page]);

  const fetchOrders = useCallback(async () => {
    try {
      const { rows, count } = await queryOrders();
      setOrders(rows);
      setTotalCount(count);
    } catch (err: unknown) {
      console.error('Error fetching orders:', err);
      toast.error(
        'Gagal memuat daftar pesanan: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setLoading(false);
    }
  }, [queryOrders]);

  useEffect(() => {
    let active = true;
    queryOrders()
      .then(({ rows, count }) => {
        if (!active) return;
        setOrders(rows);
        setTotalCount(count);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Error fetching orders:', err);
        toast.error(
          'Gagal memuat daftar pesanan: ' +
            (err instanceof Error ? err.message : 'Coba lagi')
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryOrders]);

  const handleConfirmPaid = async (orderId: string) => {
    try {
      const nowIso = new Date().toISOString();
      const { data: updated, error } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          paid_at: nowIso,
        })
        .eq('id', orderId)
        .eq('payment_status', 'pending')
        .select('id')
        .maybeSingle();

      if (error) throw error;
      if (!updated) {
        toast.info('Pesanan ini sudah diproses atau statusnya bukan pending.');
        void fetchOrders();
        return;
      }

      toast.success('Pesanan berhasil dikonfirmasi lunas! E-Tiket kini aktif.');
      window.dispatchEvent(new Event('admin:orders-updated'));
      void fetchOrders();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) =>
          prev ? { ...prev, payment_status: 'paid', paid_at: nowIso } : null
        );
      }
    } catch (err: unknown) {
      console.error('Error confirming order:', err);
      toast.error(
        'Gagal konfirmasi pesanan: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
      throw err;
    }
  };

  const handleRejectOrder = async (orderId: string, reason?: string) => {
    try {
      const rejectReason = reason || 'Pembayaran ditolak panitia';
      const { data: updated, error } = await supabase
        .from('orders')
        .update({
          payment_status: 'rejected',
          rejected_reason: rejectReason,
        })
        .eq('id', orderId)
        .eq('payment_status', 'pending')
        .select('id')
        .maybeSingle();

      if (error) throw error;
      if (!updated) {
        toast.info('Pesanan ini sudah diproses atau statusnya bukan pending.');
        void fetchOrders();
        return;
      }

      const { error: rpcErr } = await supabase.rpc('restore_quota', {
        p_order_id: orderId,
      });
      if (rpcErr) {
        console.warn('RPC restore_quota error:', rpcErr);
        toast.info('Pesanan ditolak, namun pengembalian kuota perlu diperiksa.');
      } else {
        toast.success('Pesanan ditolak dan kuota tiket berhasil dikembalikan.');
      }

      window.dispatchEvent(new Event('admin:orders-updated'));
      void fetchOrders();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) =>
          prev
            ? {
                ...prev,
                payment_status: 'rejected',
                rejected_reason: rejectReason,
              }
            : null
        );
      }
    } catch (err: unknown) {
      console.error('Error rejecting order:', err);
      toast.error(
        'Gagal menolak pesanan: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
      throw err;
    }
  };

  const filteredOrders = orders.filter((order) => {
    const matchStatus = filterStatus === 'all' || order.payment_status === filterStatus;
    const q = searchQuery.toLowerCase();
    const matchSearch =
      !q ||
      order.order_number.toLowerCase().includes(q) ||
      order.buyer_name.toLowerCase().includes(q) ||
      order.buyer_phone.includes(q) ||
      (order.buyer_email && order.buyer_email.toLowerCase().includes(q)) ||
      (order.tickets && order.tickets.some((t) => t.attendee_name.toLowerCase().includes(q)));

    return matchStatus && matchSearch;
  });

  const totalRevenue = orders
    .filter((o) => o.payment_status === 'paid')
    .reduce((sum, o) => sum + (o.total_amount || 0), 0);

  const pendingCount = orders.filter((o) => o.payment_status === 'pending').length;

  const handleExportCSV = () => {
    if (filteredOrders.length === 0) {
      return toast.info('Tidak ada data pesanan untuk diekspor.');
    }

    const headers = [
      'Nomor Order',
      'Pementasan',
      'Tanggal Dipesan',
      'Nama Pembeli',
      'No WhatsApp',
      'Email',
      'Total Bayar (IDR)',
      'Metode Pembayaran',
      'Status Pembayaran',
      'Bukti Transfer URL',
      'Jumlah Tiket',
      'Daftar Penonton & Kode Tiket',
    ];

    const rows = filteredOrders.map((o) => {
      const ticketsStr = (o.tickets || [])
        .map(
          (t) => `${t.attendee_name} (${t.ticket_code} - ${t.ticket_tiers?.name || 'Tiket'})`
        )
        .join('; ');

      return [
        `"${o.order_number}"`,
        `"${o.events?.title || '-'}"`,
        `"${new Date(o.created_at).toLocaleString('id-ID')}"`,
        `"${o.buyer_name.replace(/"/g, '""')}"`,
        `"'${o.buyer_phone}"`,
        `"${o.buyer_email || '-'}"`,
        o.total_amount,
        `"${getPaymentMethodLabel(o.payment_method)}"`,
        `"${o.payment_status}"`,
        `"${o.payment_proof_url || '-'}"`,
        o.tickets?.length || 0,
        `"${ticketsStr.replace(/"/g, '""')}"`,
      ].join(',');
    });

    const csvContent =
      'data:text/csv;charset=utf-8,\uFEFF' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `pesanan_tiket_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Export CSV pesanan berhasil diunduh.');
  };

  return (
    <div className="flex flex-col gap-5 pb-10">
      <OrdersToolbar
        events={events}
        selectedEventId={selectedEventId}
        setSelectedEventId={handleSelectEvent}
        searchQuery={searchQuery}
        setSearchQuery={handleSearchChange}
        filterStatus={filterStatus}
        setFilterStatus={handleFilterStatus}
        onExportCSV={handleExportCSV}
        totalOrders={totalCount || filteredOrders.length}
        totalRevenue={totalRevenue}
        pendingCount={pendingCount}
      />

      <OrdersList
        orders={filteredOrders}
        onViewOrder={(order) => {
          setSelectedOrder(order);
          setIsModalOpen(true);
        }}
        onConfirmPaid={handleConfirmPaid}
        loading={loading}
        showEventColumn={selectedEventId === 'all'}
      />

      <div className="overflow-hidden rounded-xl border border-border/70">
        <AdminPagination
          page={page}
          totalCount={totalCount || filteredOrders.length}
          onPageChange={setPage}
          itemLabel="pesanan"
          loading={loading}
        />
      </div>

      <OrdersModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        order={selectedOrder}
        onConfirmPaid={handleConfirmPaid}
        onRejectOrder={handleRejectOrder}
      />
    </div>
  );
}
