'use client';

import { useState } from 'react';
import {
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Image as ImageIcon,
  Ticket,
  Phone,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminEmptyState, ConfirmAlertDialog } from '@/app/admin/_components';
import { getPaymentMethodLabel } from '@/lib/payment';
import type { OrderDetail } from './orders-modal';

interface OrdersListProps {
  orders: OrderDetail[];
  onViewOrder: (order: OrderDetail) => void;
  onConfirmPaid: (orderId: string) => Promise<void>;
  loading: boolean;
  showEventColumn?: boolean;
}

export function OrdersList({
  orders,
  onViewOrder,
  onConfirmPaid,
  loading,
  showEventColumn = false,
}: OrdersListProps) {
  const [pendingConfirmOrder, setPendingConfirmOrder] = useState<OrderDetail | null>(null);
  if (loading) {
    return (
      <Card className="p-8 text-xs text-muted-foreground text-center">
        Memuat daftar pesanan...
      </Card>
    );
  }

  if (orders.length === 0) {
    return (
      <AdminEmptyState
        icon={Ticket}
        title="Tidak Ada Pesanan"
        description="Belum ada pesanan tiket yang cocok dengan filter pementasan, status, atau kata kunci pencarian saat ini."
      />
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'paid':
        return (
          <Badge variant="outline" className="border-success-border bg-success-soft text-success">
            <CheckCircle2 />
            <span>Lunas</span>
          </Badge>
        );
      case 'pending':
        return (
          <Badge variant="outline" className="border-warning-border bg-warning-soft text-warning">
            <Clock />
            <span>Verifikasi</span>
          </Badge>
        );
      case 'rejected':
        return (
          <Badge variant="destructive">
            <XCircle />
            <span>Ditolak</span>
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            <AlertCircle />
            <span>Kedaluwarsa</span>
          </Badge>
        );
    }
  };

  const getTicketsSummary = (order: OrderDetail) => {
    if (!order.tickets || order.tickets.length === 0) return '-';
    const countByTier: Record<string, number> = {};
    for (const t of order.tickets) {
      const tierName = t.ticket_tiers?.name || 'Tiket';
      countByTier[tierName] = (countByTier[tierName] || 0) + 1;
    }
    return Object.entries(countByTier)
      .map(([tier, count]) => `${count}x ${tier}`)
      .join(', ');
  };

  return (
    <Card className="overflow-hidden py-0">
      <div className="hidden md:block">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="w-12 text-center text-micro uppercase tracking-wider">
                No
              </TableHead>
              <TableHead className="text-micro uppercase tracking-wider">
                Order # / Tanggal
              </TableHead>
              {showEventColumn && (
                <TableHead className="text-micro uppercase tracking-wider">Pementasan</TableHead>
              )}
              <TableHead className="text-micro uppercase tracking-wider">Pembeli</TableHead>
              <TableHead className="text-micro uppercase tracking-wider">Rincian Tiket</TableHead>
              <TableHead className="text-right text-micro uppercase tracking-wider">
                Total Bayar
              </TableHead>
              <TableHead className="text-center text-micro uppercase tracking-wider">Bukti</TableHead>
              <TableHead className="text-center text-micro uppercase tracking-wider">Status</TableHead>
              <TableHead className="text-right text-micro uppercase tracking-wider">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.map((order, idx) => (
              <TableRow key={order.id}>
                <TableCell className="text-center text-muted-foreground font-mono tabular-nums">
                  {idx + 1}
                </TableCell>

                <TableCell>
                  <div className="font-mono font-semibold text-foreground tracking-wide">
                    {order.order_number}
                  </div>
                  <div className="text-micro text-muted-foreground mt-0.5 tabular-nums">
                    {new Date(order.created_at).toLocaleString('id-ID', {
                      dateStyle: 'short',
                      timeStyle: 'short',
                    })}
                  </div>
                </TableCell>

                {showEventColumn && (
                  <TableCell>
                    <span className="text-muted-foreground font-medium line-clamp-1 max-w-[160px]">
                      {order.events?.title || '-'}
                    </span>
                  </TableCell>
                )}

                <TableCell>
                  <div className="font-semibold text-foreground">{order.buyer_name}</div>
                  <div className="text-micro text-muted-foreground flex items-center gap-1 mt-0.5 tabular-nums">
                    <Phone className="size-3" />
                    <span>{order.buyer_phone}</span>
                  </div>
                </TableCell>

                <TableCell>
                  <div className="text-foreground font-medium">
                    {getTicketsSummary(order)}
                  </div>
                  <div className="text-micro text-muted-foreground">
                    Total {order.tickets?.length || 0} penonton
                  </div>
                </TableCell>

                <TableCell className="text-right">
                  <div className="font-mono font-semibold text-foreground tabular-nums">
                    Rp {order.total_amount.toLocaleString('id-ID')}
                  </div>
                  <div className="text-micro text-muted-foreground">
                    {getPaymentMethodLabel(order.payment_method)}
                  </div>
                </TableCell>

                <TableCell className="text-center">
                  {order.payment_proof_url ? (
                    <button
                      type="button"
                      onClick={() => onViewOrder(order)}
                      className="inline-flex cursor-pointer"
                    >
                      <Badge variant="outline" className="border-info-border bg-info-soft text-info hover:opacity-80">
                        <ImageIcon />
                        <span>Ada Bukti</span>
                      </Badge>
                    </button>
                  ) : (
                    <span className="text-micro text-muted-foreground">Belum Ada</span>
                  )}
                </TableCell>

                <TableCell className="text-center">
                  {getStatusBadge(order.payment_status)}
                </TableCell>

                <TableCell className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onViewOrder(order)}
                      aria-label={`Lihat detail ${order.order_number}`}
                      title="Lihat Detail Pesanan"
                      className="cursor-pointer"
                    >
                      <Eye />
                    </Button>
                    {order.payment_status === 'pending' && (
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => setPendingConfirmOrder(order)}
                        title="Langsung Konfirmasi Lunas"
                        className="cursor-pointer"
                      >
                        Lunas
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden divide-y">
        {orders.map((order) => (
          <div key={order.id} className="p-4 flex flex-col gap-3">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-mono text-sm font-semibold text-foreground tracking-wide">
                  {order.order_number}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {order.buyer_name} • {order.buyer_phone}
                </p>
                {showEventColumn && order.events?.title && (
                  <p className="text-micro text-primary-content mt-0.5 truncate">
                    {order.events.title}
                  </p>
                )}
              </div>
              {getStatusBadge(order.payment_status)}
            </div>

            <div className="flex items-center justify-between gap-2 rounded-lg border bg-muted/25 px-3 py-2 text-xs">
              <div className="min-w-0">
                <p className="text-foreground font-medium truncate">
                  {getTicketsSummary(order)}
                </p>
                <p className="text-micro text-muted-foreground">
                  {order.tickets?.length || 0} E-Tiket
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="font-mono font-semibold text-foreground tabular-nums">
                  Rp {order.total_amount.toLocaleString('id-ID')}
                </span>
                <p className="text-micro text-muted-foreground">
                  {getPaymentMethodLabel(order.payment_method)}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onViewOrder(order)}
                className="flex-1 cursor-pointer"
              >
                <Eye />
                <span>Detail &amp; Bukti</span>
              </Button>
              {order.payment_status === 'pending' && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setPendingConfirmOrder(order)}
                  className="flex-1 cursor-pointer"
                >
                  Konfirmasi Lunas
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      <ConfirmAlertDialog
        open={Boolean(pendingConfirmOrder)}
        onOpenChange={(open) => !open && setPendingConfirmOrder(null)}
        variant="default"
        title={`Konfirmasi lunas pesanan ${pendingConfirmOrder?.order_number || ''}?`}
        description="Pesanan akan ditandai lunas dan e-tiket pembeli segera diaktifkan."
        confirmLabel="Konfirmasi Lunas"
        onConfirm={async () => {
          if (!pendingConfirmOrder) return;
          await onConfirmPaid(pendingConfirmOrder.id);
        }}
      />
    </Card>
  );
}
