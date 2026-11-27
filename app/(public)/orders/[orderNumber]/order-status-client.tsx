'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, Clock, CheckCircle2, XCircle, Upload, Loader2, AlertTriangle, Copy, Check } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { GlobalConfig } from '@/lib/config';
import type { OrderItem, TicketItem } from '@/lib/types';

interface OrderStatusClientProps {
  order: OrderItem;
  tickets: TicketItem[];
  config?: GlobalConfig;
}

function formatPrice(price: number) {
  if (!price || price === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price);
}

function formatDate(dateStr: string) {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateStr;
  }
}

function timeRemaining(expiresAt: string) {
  const diff = new Date(expiresAt).getTime() - Date.now();
  if (diff <= 0) return 'Kedaluwarsa';
  const hours = Math.floor(diff / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  return `${hours}j ${minutes}m tersisa`;
}

const statusConfig = {
  pending: {
    icon: Clock,
    label: 'Menunggu Pembayaran',
    color: 'text-primary-content',
    bg: 'bg-primary-soft border-primary-border',
  },
  paid: {
    icon: CheckCircle2,
    label: 'Pembayaran Dikonfirmasi',
    color: 'text-success',
    bg: 'bg-success-soft border-success-border',
  },
  expired: {
    icon: XCircle,
    label: 'Pesanan Kedaluwarsa',
    color: 'text-content-muted',
    bg: 'bg-glass border-line',
  },
  rejected: {
    icon: AlertTriangle,
    label: 'Pembayaran Ditolak',
    color: 'text-danger',
    bg: 'bg-danger-soft border-danger-border',
  },
};

export function OrderStatusClient({ order, tickets, config }: OrderStatusClientProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const status = statusConfig[order.payment_status as keyof typeof statusConfig] || statusConfig.pending;
  const StatusIcon = status.icon;
  const isPending = order.payment_status === 'pending';
  const isPaid = order.payment_status === 'paid';

  const handleUploadProof = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`/api/orders/${encodeURIComponent(order.order_number)}/proof`, {
        method: 'POST',
        body: formData,
      });

      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        error?: string;
      };

      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Gagal mengunggah bukti pembayaran.');
      }

      setUploadSuccess(true);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : 'Gagal mengunggah bukti. Coba lagi.');
    } finally {
      setUploading(false);
    }
  };

  const handleCopyOrderNumber = () => {
    navigator.clipboard.writeText(order.order_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen pt-24 sm:pt-28 pb-16">
      <div className="max-w-2xl mx-auto px-4 sm:px-6">
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 text-sm text-content-subtle hover:text-content transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Cari Pesanan Lain
        </Link>
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex flex-col gap-6"
        >
          {/* Status Banner */}
          <div className={`flex items-center justify-center gap-3 rounded-panel border p-5 ${status.bg}`}>
            <StatusIcon className={`w-5 h-5 ${status.color}`} />
            <span className={`text-sm font-semibold ${status.color}`}>{status.label}</span>
          </div>

          {/* Order Details */}
          <div className="mac-glass rounded-panel p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest">
                Detail Pesanan
              </h2>
              <button
                onClick={handleCopyOrderNumber}
                className="flex items-center gap-1.5 text-xs text-content-subtle hover:text-content transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3 h-3 text-success" /> : <Copy className="w-3 h-3" />}
                {order.order_number}
              </button>
            </div>
            <div className="flex flex-col gap-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-content-subtle">Event</span>
                <span className="text-content font-medium">{order.events?.title || '-'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-subtle">Pembeli</span>
                <span className="text-content">{order.buyer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-subtle">WhatsApp</span>
                <span className="text-content">{order.buyer_phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-subtle">Total</span>
                <span className="text-content font-bold">{formatPrice(order.total_amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-content-subtle">Tanggal Pesan</span>
                <span className="text-content-muted text-xs">{formatDate(order.created_at)}</span>
              </div>
              {isPending && (
                <div className="flex justify-between">
                  <span className="text-content-subtle">Batas Bayar</span>
                  <span className="text-primary-content text-xs font-medium">{timeRemaining(order.expires_at)}</span>
                </div>
              )}
            </div>
          </div>

          {/* Payment Instructions (Pending) */}
          {isPending && (
            <div className="mac-glass rounded-panel p-5 sm:p-6">
              <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                Instruksi Pembayaran
              </h2>
              <div className="flex flex-col gap-3 text-sm">
                <div className="mac-glass-subtle rounded-control p-4">
                  <p className="text-content-subtle text-xs mb-1">Transfer ke</p>
                  <p className="text-content font-semibold">{config?.bankName || 'Bank BRI'}</p>
                  <p className="text-content font-mono text-lg tracking-wider mt-1">{config?.bankAccountNumber || '1234 5678 9012 3456'}</p>
                  <p className="text-content-muted text-xs mt-1">a.n. {config?.bankAccountHolder || 'Teater Dekik'}</p>
                </div>
                <p className="text-content-subtle text-xs">
                  Jumlah transfer: <span className="text-content font-semibold">{formatPrice(order.total_amount)}</span>
                </p>
                <p className="text-content-subtle text-xs">
                  Setelah transfer, unggah bukti pembayaran di bawah. Admin akan memverifikasi dalam 1×24 jam.
                </p>
              </div>

              {/* Upload Proof */}
              <div className="mt-4">
                {uploadError && (
                  <div className="mb-3 p-3 rounded-control bg-danger-soft border border-danger-border text-danger text-xs">
                    {uploadError}
                  </div>
                )}

                {uploadSuccess || order.payment_proof_url ? (
                  <div className="flex items-center gap-2 p-3 rounded-control bg-success-soft border border-success-border text-success text-sm">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Bukti pembayaran berhasil diunggah. Menunggu verifikasi admin.
                  </div>
                ) : (
                  <>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadProof(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="flex items-center justify-center gap-2 w-full px-6 py-3 rounded-control bg-inverse text-inverse-foreground text-sm font-semibold hover:bg-inverse-hover transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer shadow-control"
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Mengunggah...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4" />
                          Unggah Bukti Pembayaran
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}

          {/* E-Tickets (Paid) */}
          {isPaid && tickets.length > 0 && (
            <div className="mac-glass rounded-panel p-5 sm:p-6">
              <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                E-Tiket Anda
              </h2>
              <div className="flex flex-col gap-3">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="mac-glass-subtle rounded-control p-4"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-sm text-content font-medium">{ticket.attendee_name}</p>
                        <p className="text-xs text-content-subtle mt-0.5">{ticket.ticket_tiers?.name}</p>
                        <p className="text-nano text-content-subtle font-mono mt-1">{ticket.ticket_code}</p>
                      </div>
                      <div className="shrink-0 p-1.5 bg-[var(--app-qr-bg)] rounded-compact flex items-center justify-center shadow-control">
                        <QRCodeSVG 
                          value={ticket.signed_qr_token || JSON.stringify({
                            ticket_code: ticket.ticket_code,
                            qr_hash: ticket.qr_code_hash,
                            id: ticket.id,
                          })}
                          size={64}
                          bgColor="var(--app-qr-bg)"
                          fgColor="var(--app-qr-fg)"
                          level="M"
                        />
                      </div>
                    </div>
                    {ticket.is_checked_in && (
                      <div className="mt-2 text-xs text-success flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Sudah check-in
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-nano text-content-subtle mt-4 text-center">
                Tunjukkan kode QR tiket saat masuk venue. Satu tiket hanya berlaku untuk satu kali masuk.
              </p>
            </div>
          )}

          {/* Rejected reason */}
          {order.payment_status === 'rejected' && order.rejected_reason && (
            <div className="bg-danger-soft border border-danger-border rounded-panel p-5">
              <p className="text-sm text-danger">
                <span className="font-semibold">Alasan penolakan:</span> {order.rejected_reason}
              </p>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
}
