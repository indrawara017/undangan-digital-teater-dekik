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
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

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

  if (!isOpen || !order) return null;

  const handleConfirm = async () => {
    if (
      !confirm(
        `Konfirmasi pembayaran untuk pesanan ${order.order_number}? Tiket akan berstatus aktif.`
      )
    ) {
      return;
    }
    setProcessing(true);
    try {
      await onConfirmPaid(order.id);
      onClose();
    } catch {
      // handled in parent toast
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    setProcessing(true);
    try {
      await onRejectOrder(order.id, rejectReason.trim() || undefined);
      setShowRejectInput(false);
      onClose();
    } catch {
      // handled in parent toast
    } finally {
      setProcessing(false);
    }
  };

  const formattedPhone = order.buyer_phone.replace(/\D/g, '');
  const cleanPhone = formattedPhone.startsWith('0')
    ? '62' + formattedPhone.slice(1)
    : formattedPhone;

  const waMessage = encodeURIComponent(
    `Halo ${order.buyer_name},\n\nKami dari Panitia Teater Dekik mengenai pesanan tiket Anda #${order.order_number} untuk pementasan "${order.events?.title || 'Teater Dekik'}".\n\nStatus pesanan Anda saat ini: ${order.payment_status.toUpperCase()}.\n\nTerima kasih!`
  );

  const waUrl = `https://wa.me/${cleanPhone}?text=${waMessage}`;

  const statusBadgeClass =
    order.payment_status === 'paid'
      ? 'border-success-border bg-success-soft text-success'
      : order.payment_status === 'pending'
      ? 'border-warning-border bg-warning-soft text-warning'
      : '';

  const statusLabel =
    order.payment_status === 'paid'
      ? 'LUNAS'
      : order.payment_status === 'pending'
      ? 'MENUNGGU VERIFIKASI'
      : order.payment_status === 'rejected'
      ? 'DITOLAK'
      : 'KEDALUWARSA';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2.5 flex-wrap">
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

        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="rounded-lg border bg-muted/25 p-4 space-y-2.5">
              <div className="text-micro font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <User className="size-3.5 text-info" />
                <span>Data Pembeli</span>
              </div>
              <div>
                <div className="text-sm font-semibold text-foreground">{order.buyer_name}</div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-1">
                  <Phone className="size-3" />
                  <span>{order.buyer_phone}</span>
                </div>
                {order.buyer_email && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 break-all">
                    <Mail className="size-3 shrink-0" />
                    <span>{order.buyer_email}</span>
                  </div>
                )}
              </div>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-success-soft hover:bg-success-solid/20 text-success text-xs font-medium border border-success-border transition-colors"
              >
                <MessageCircle className="size-3.5" />
                <span>Chat WhatsApp</span>
                <ExternalLink className="size-3" />
              </a>
            </div>

            <div className="rounded-lg border bg-muted/25 p-4 space-y-2.5">
              <div className="text-micro font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <CreditCard className="size-3.5 text-primary-content" />
                <span>Rincian Pembayaran</span>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Total Nominal</div>
                <div className="text-xl font-bold text-foreground font-mono tabular-nums mt-0.5">
                  Rp {order.total_amount.toLocaleString('id-ID')}
                </div>
                <div className="text-micro text-muted-foreground mt-1">
                  Metode: Transfer Manual Bank
                </div>
              </div>
              {order.paid_at && (
                <div className="text-micro text-success">
                  Dikonfirmasi: {new Date(order.paid_at).toLocaleString('id-ID')}
                </div>
              )}
              {order.rejected_reason && (
                <div className="text-micro text-danger">
                  Alasan ditolak: {order.rejected_reason}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg border bg-muted/25 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="text-micro font-semibold text-muted-foreground uppercase tracking-wider">
                Bukti Pembayaran Transfer
              </div>
              {order.payment_proof_url && (
                <a
                  href={order.payment_proof_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-info hover:underline flex items-center gap-1"
                >
                  <span>Buka Resolusi Penuh</span>
                  <ExternalLink className="size-3" />
                </a>
              )}
            </div>

            {order.payment_proof_url ? (
              <div className="relative rounded-lg overflow-hidden border bg-background max-h-72 flex items-center justify-center">
                <img
                  src={order.payment_proof_url}
                  alt="Bukti Transfer"
                  className="max-h-72 w-auto object-contain"
                />
              </div>
            ) : (
              <div className="py-6 px-4 rounded-lg border border-dashed text-center bg-background/40">
                <Clock className="size-6 text-muted-foreground mx-auto mb-2" />
                <p className="text-xs text-muted-foreground">
                  Pembeli belum mengunggah bukti transfer pembayaran.
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2.5">
            <div className="text-micro font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Ticket className="size-3.5 text-primary-content" />
              <span>Daftar E-Tiket ({order.tickets?.length || 0} Tiket)</span>
            </div>

            {order.tickets && order.tickets.length > 0 ? (
              <div className="divide-y rounded-lg border bg-muted/20 overflow-hidden">
                {order.tickets.map((t, i) => (
                  <div
                    key={t.id}
                    className="p-3.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-muted-foreground font-mono w-5 text-center shrink-0 tabular-nums">
                        {i + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground truncate">
                          {t.attendee_name}
                        </p>
                        <p className="text-micro text-muted-foreground truncate">
                          {t.ticket_tiers?.name || 'Tiket'} •{' '}
                          <span className="font-mono">{t.ticket_code}</span>
                        </p>
                      </div>
                    </div>
                    {t.is_checked_in ? (
                      <Badge variant="outline" className="border-success-border bg-success-soft text-success">
                        Sudah Check-In
                      </Badge>
                    ) : (
                      <Badge variant="outline">Belum Masuk</Badge>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-4 text-center text-xs text-muted-foreground border rounded-lg">
                Tidak ada data tiket individual.
              </div>
            )}
          </div>

          {showRejectInput && (
            <div className="p-4 rounded-lg border border-danger-border bg-danger-soft space-y-3">
              <div className="text-xs font-semibold text-danger flex items-center gap-1.5">
                <AlertTriangle className="size-4 shrink-0" />
                <span>Tolak Pesanan Ini &amp; Kembalikan Kuota Tiket</span>
              </div>
              <Input
                type="text"
                placeholder="Masukkan alasan penolakan (misal: Bukti tidak valid / Nominal kurang)..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowRejectInput(false)}
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={handleReject}
                  disabled={processing}
                >
                  {processing && <Loader2 className="animate-spin" />}
                  <span>Konfirmasi Tolak</span>
                </Button>
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-between gap-2 pt-2">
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
            <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer">
              Tutup
            </Button>

            {order.payment_status !== 'paid' && (
              <Button
                type="button"
                onClick={handleConfirm}
                disabled={processing}
                className="cursor-pointer"
              >
                {processing ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <CheckCircle2 />
                )}
                <span>Konfirmasi Lunas</span>
              </Button>
            )}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
