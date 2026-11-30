'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  MessageCircle,
  Ticket,
  User,
  Phone,
  Mail,
  CreditCard,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { ConfirmAlertDialog } from '@/app/admin/_components';
import { getPaymentMethodLabel } from '@/lib/payment';

export interface OrderDetail {
  id: string;
  order_number: string;
  event_id: string;
  buyer_name: string;
  buyer_email: string | null;
  buyer_phone: string;
  total_amount: number;
  payment_method: string;
  payment_status: 'pending' | 'paid' | 'expired' | 'rejected';
  payment_proof_url: string | null;
  expires_at: string;
  paid_at: string | null;
  rejected_reason: string | null;
  created_at: string;
  events?: {
    id: string;
    title: string;
    date: string;
  };
  tickets?: Array<{
    id: string;
    ticket_code: string;
    qr_code_hash: string;
    attendee_name: string;
    is_checked_in: boolean;
    checked_in_at: string | null;
    ticket_tiers?: {
      id: string;
      name: string;
      price: number;
    };
  }>;
}

interface OrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: OrderDetail | null;
  onConfirmPaid: (orderId: string) => Promise<void>;
  onRejectOrder: (orderId: string, reason?: string) => Promise<void>;
}

export function OrdersModal({
  isOpen,
  onClose,
  order,
  onConfirmPaid,
  onRejectOrder,
}: OrdersModalProps) {
  const [processing, setProcessing] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);
  const [confirmPaidOpen, setConfirmPaidOpen] = useState(false);

  const handleClose = () => {
    if (processing) return;
    setShowRejectInput(false);
    setRejectReason('');
    setConfirmPaidOpen(false);
    onClose();
  };

  const handleConfirmPaid = async () => {
    if (!order) return;
    setProcessing(true);
    try {
      await onConfirmPaid(order.id);
      setConfirmPaidOpen(false);
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!order) return;
    setProcessing(true);
    try {
      await onRejectOrder(order.id, rejectReason.trim() || undefined);
      setShowRejectInput(false);
      setRejectReason('');
      onClose();
    } finally {
      setProcessing(false);
    }
  };

  const formattedPhone = (order?.buyer_phone || '').replace(/\D/g, '');
  const cleanPhone = formattedPhone.startsWith('0')
    ? '62' + formattedPhone.slice(1)
    : formattedPhone;

  const waMessage = order
    ? encodeURIComponent(
        `Halo ${order.buyer_name},\n\nKami dari Panitia Teater Dekik mengenai pesanan tiket Anda #${order.order_number} untuk pementasan "${order.events?.title || 'Teater Dekik'}".\n\nStatus pesanan Anda saat ini: ${order.payment_status.toUpperCase()}.\n\nTerima kasih!`
      )
    : '';

  const waUrl = `https://wa.me/${cleanPhone}?text=${waMessage}`;

  const statusBadgeClass =
    order?.payment_status === 'paid'
      ? 'border-success-border bg-success-soft text-success'
      : order?.payment_status === 'pending'
      ? 'border-warning-border bg-warning-soft text-warning'
      : '';

  const statusLabel =
    order?.payment_status === 'paid'
      ? 'LUNAS'
      : order?.payment_status === 'pending'
      ? 'MENUNGGU VERIFIKASI'
      : order?.payment_status === 'rejected'
      ? 'DITOLAK'
      : 'KEDALUWARSA';

  return (
    <>
      <Dialog open={isOpen && Boolean(order)} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent className="sm:max-w-xl">
          {order && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 flex-wrap">
                  <DialogTitle className="font-mono">{order.order_number}</DialogTitle>
                  <Badge
                    variant={order.payment_status === 'rejected' ? 'destructive' : 'outline'}
                    className={statusBadgeClass}
                  >
                    {statusLabel}
                  </Badge>
                </div>
                <DialogDescription>
                  {order.events?.title || 'Pementasan Teater'} •{' '}
                  {new Date(order.created_at).toLocaleString('id-ID', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}
                </DialogDescription>
              </DialogHeader>

              <DialogBody>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-lg border bg-muted/20 p-3.5 space-y-2.5">
                    <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <User className="size-3.5" />
                      <span>Pembeli</span>
                    </div>
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-foreground">
                        {order.buyer_name}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Phone className="size-3 shrink-0" />
                        <span>{order.buyer_phone}</span>
                      </div>
                      {order.buyer_email && (
                        <div className="text-xs text-muted-foreground flex items-center gap-1.5 break-all">
                          <Mail className="size-3 shrink-0" />
                          <span>{order.buyer_email}</span>
                        </div>
                      )}
                    </div>
                    <Button variant="outline" size="xs" asChild className="cursor-pointer">
                      <a href={waUrl} target="_blank" rel="noopener noreferrer">
                        <MessageCircle className="size-3 text-success" />
                        <span>Chat WhatsApp</span>
                        <ExternalLink className="size-3" />
                      </a>
                    </Button>
                  </div>

                  <div className="rounded-lg border bg-muted/20 p-3.5 space-y-2">
                    <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <CreditCard className="size-3.5" />
                      <span>Pembayaran</span>
                    </div>
                    <div>
                      <div className="text-xl font-bold text-foreground font-mono tabular-nums">
                        Rp {order.total_amount.toLocaleString('id-ID')}
                      </div>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {getPaymentMethodLabel(order.payment_method)}
                      </div>
                    </div>
                    {order.paid_at && (
                      <div className="text-xs text-success">
                        Dikonfirmasi: {new Date(order.paid_at).toLocaleString('id-ID')}
                      </div>
                    )}
                    {order.rejected_reason && (
                      <div className="text-xs text-destructive">
                        Alasan ditolak: {order.rejected_reason}
                      </div>
                    )}
                  </div>
                </div>

                <div className="rounded-lg border bg-muted/20 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
                      Bukti Transfer
                    </span>
                    {order.payment_proof_url && (
                      <a
                        href={order.payment_proof_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                      >
                        <span>Buka Penuh</span>
                        <ExternalLink className="size-3" />
                      </a>
                    )}
                  </div>

                  {order.payment_proof_url ? (
                    <div className="relative flex max-h-56 items-center justify-center overflow-hidden rounded-lg border bg-background">
                      <img
                        src={order.payment_proof_url}
                        alt="Bukti Transfer"
                        className="max-h-56 w-auto object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 rounded-lg border border-dashed bg-background/40 px-4 py-5 text-center">
                      <Clock className="size-5 text-muted-foreground" />
                      <p className="text-xs text-muted-foreground">
                        Pembeli belum mengunggah bukti transfer.
                      </p>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Ticket className="size-3.5" />
                    <span>E-Tiket ({order.tickets?.length || 0})</span>
                  </div>

                  {order.tickets && order.tickets.length > 0 ? (
                    <div className="divide-y rounded-lg border bg-muted/15 overflow-hidden">
                      {order.tickets.map((t, i) => (
                        <div
                          key={t.id}
                          className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="text-muted-foreground font-mono w-4 text-center shrink-0 tabular-nums">
                              {i + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="font-medium text-foreground truncate">
                                {t.attendee_name}
                              </p>
                              <p className="text-[11px] text-muted-foreground truncate">
                                {t.ticket_tiers?.name || 'Tiket'} •{' '}
                                <span className="font-mono">{t.ticket_code}</span>
                              </p>
                            </div>
                          </div>
                          {t.is_checked_in ? (
                            <Badge
                              variant="outline"
                              className="border-success-border bg-success-soft text-success shrink-0"
                            >
                              Check-In
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="shrink-0">
                              Belum Masuk
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="py-4 text-center text-xs text-muted-foreground border rounded-lg">
                      Tidak ada data tiket individual.
                    </p>
                  )}
                </div>

                {showRejectInput && (
                  <div className="p-3.5 rounded-lg border border-destructive/30 bg-destructive/5 space-y-2.5">
                    <div className="text-xs font-medium text-destructive flex items-center gap-1.5">
                      <AlertTriangle className="size-4 shrink-0" />
                      <span>Tolak Pesanan &amp; Kembalikan Kuota</span>
                    </div>
                    <Input
                      type="text"
                      placeholder="Alasan penolakan (contoh: Bukti tidak valid)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRejectInput(false)}
                        disabled={processing}
                        className="cursor-pointer"
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        onClick={handleReject}
                        disabled={processing}
                        className="cursor-pointer"
                      >
                        {processing && <Loader2 className="animate-spin" />}
                        <span>Konfirmasi Tolak</span>
                      </Button>
                    </div>
                  </div>
                )}
              </DialogBody>

              <DialogFooter className="sm:justify-between">
                <div>
                  {order.payment_status !== 'rejected' && !showRejectInput && (
                    <Button
                      type="button"
                      variant="destructive"
                      onClick={() => setShowRejectInput(true)}
                      disabled={processing}
                      className="w-full sm:w-auto cursor-pointer"
                    >
                      Tolak Pesanan
                    </Button>
                  )}
                </div>

                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClose}
                    disabled={processing}
                    className="cursor-pointer"
                  >
                    Tutup
                  </Button>

                  {order.payment_status !== 'paid' && (
                    <Button
                      type="button"
                      onClick={() => setConfirmPaidOpen(true)}
                      disabled={processing}
                      className="cursor-pointer"
                    >
                      {processing ? <Loader2 className="animate-spin" /> : <CheckCircle2 />}
                      <span>Konfirmasi Lunas</span>
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmAlertDialog
        open={confirmPaidOpen}
        onOpenChange={setConfirmPaidOpen}
        variant="default"
        title={`Konfirmasi lunas pesanan ${order?.order_number || ''}?`}
        description="Pembayaran akan ditandai lunas dan seluruh e-tiket pada pesanan ini menjadi aktif."
        confirmLabel="Konfirmasi Lunas"
        onConfirm={handleConfirmPaid}
      />
    </>
  );
}
