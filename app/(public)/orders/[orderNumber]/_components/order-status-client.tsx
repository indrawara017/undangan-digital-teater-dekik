'use client';

import { useEffect, useState, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  Upload,
  Loader2,
  Copy,
  Check,
  Download,
  MessageCircle,
  ExternalLink,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getStatusConfig, StatusBadge } from '@/components/ui/status-badge';
import type { GlobalConfig } from '@/lib/config';
import { POLLING_LIMITS, UPLOAD_LIMITS } from '@/lib/config/limits';
import { saveLastOrderNumber } from '@/lib/client-storage';
import { compressImageFile } from '@/lib/image-crop';
import {
  buildOrderPaymentWhatsAppUrl,
  getPaymentMethodLabel,
  resolveConfiguredPaymentAccounts,
} from '@/lib/payment';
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

const STATUS_LABELS: Record<string, string> = {
  pending: 'Menunggu Pembayaran',
  paid: 'Pembayaran Dikonfirmasi',
  expired: 'Pesanan Kedaluwarsa',
  rejected: 'Pembayaran Ditolak',
};

export function OrderStatusClient({ order, tickets, config }: OrderStatusClientProps) {
  const router = useRouter();
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [proofPreviewUrl, setProofPreviewUrl] = useState<string | null>(
    order.payment_proof_url ?? null,
  );
  const [copied, setCopied] = useState(false);
  const [copiedAccountId, setCopiedAccountId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Simpan HANYA nomor pesanan di perangkat agar /orders dapat menampilkannya langsung
  useEffect(() => {
    saveLastOrderNumber(order.order_number);
  }, [order.order_number]);

  // Bersihkan blob URL pratinjau lokal saat unmount atau diganti
  useEffect(() => {
    return () => {
      if (proofPreviewUrl && proofPreviewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(proofPreviewUrl);
      }
    };
  }, [proofPreviewUrl]);

  // Polling status ringan setiap 20 detik hanya saat tab terlihat dan pesanan masih pending
  useEffect(() => {
    if (order.payment_status !== 'pending') return;

    const refreshWhenVisible = () => {
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
        return;
      }
      router.refresh();
    };

    const intervalId = window.setInterval(
      refreshWhenVisible,
      POLLING_LIMITS.orderStatusIntervalMs,
    );

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        router.refresh();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [order.payment_status, router]);

  const status = getStatusConfig(order.payment_status);
  const isPending = order.payment_status === 'pending';
  const isPaid = order.payment_status === 'paid';
  const statusLabel =
    isPaid && order.payment_method === 'free_ticket'
      ? 'Tiket Gratis Terbit'
      : STATUS_LABELS[order.payment_status] || status.label;

  const configuredAccounts = resolveConfiguredPaymentAccounts(config);
  const hasQrisImage = Boolean(config?.qrisImageUrl?.trim());
  const isQrisOrder = order.payment_method === 'qris' && hasQrisImage;
  const matchingAccounts = (() => {
    if (order.payment_method === 'ewallet') {
      const ewallets = configuredAccounts.filter((acc) => acc.type === 'ewallet');
      if (ewallets.length > 0) return ewallets;
    }
    if (order.payment_method === 'manual_transfer') {
      const banks = configuredAccounts.filter((acc) => acc.type === 'bank');
      if (banks.length > 0) return banks;
    }
    return configuredAccounts;
  })();

  const whatsappConfirmUrl = buildOrderPaymentWhatsAppUrl({
    orderNumber: order.order_number,
    eventTitle: order.events?.title,
    buyerName: order.buyer_name,
    totalAmount: order.total_amount,
    paymentMethod: order.payment_method,
    whatsapp: config?.whatsapp,
  });

  const handleCopyAccount = (id: string, accountNumber: string) => {
    navigator.clipboard.writeText(accountNumber);
    setCopiedAccountId(id);
    setTimeout(() => setCopiedAccountId((prev) => (prev === id ? null : prev)), 2000);
  };

  const handleUploadProof = async (file: File) => {
    setUploading(true);
    setUploadError(null);
    if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
      setProofPreviewUrl(URL.createObjectURL(file));
    }
    try {
      let fileToUpload = file;
      try {
        const compressed = await compressImageFile(file, {
          maxDimension: UPLOAD_LIMITS.proofMaxDimension,
          preferredFormat: 'jpeg',
          quality: 0.85,
          maxBytes: UPLOAD_LIMITS.proofMaxBytes,
        });
        fileToUpload = compressed.file;
      } catch {
        // Fallback ke file asli bila browser/lingkungan tidak mendukung kompresi canvas
      }

      const formData = new FormData();
      formData.append('file', fileToUpload);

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

  const handleDownloadTicketQr = (ticketCode: string) => {
    const svgEl = document.getElementById(`ticket-qr-${ticketCode}`);
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new window.Image();
    img.onload = () => {
      const padding = 24;
      const size = 280 + padding * 2;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, size, size);
        ctx.drawImage(img, padding, padding, 280, 280);
        const link = document.createElement('a');
        link.download = `e-tiket-${ticketCode}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
      }
      URL.revokeObjectURL(url);
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  };

  return (
    <div className="min-h-dvh pt-24 sm:pt-28 pb-16">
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
          <div className={`flex items-center justify-center rounded-panel border p-5 ${status.surfaceClass}`}>
            <StatusBadge
              status={order.payment_status}
              label={statusLabel}
              className="border-0 bg-transparent text-sm px-0"
            />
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
                <span className="text-content-subtle">Metode Pembayaran</span>
                <span className="text-content font-medium">{getPaymentMethodLabel(order.payment_method)}</span>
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
                {isQrisOrder && config?.qrisImageUrl && (
                  <div className="mac-glass-subtle rounded-control p-4 flex flex-col items-center text-center gap-3">
                    <p className="text-content-subtle text-xs">
                      Scan {config.qrisLabel?.trim() || 'QRIS Teater Dekik'} menggunakan aplikasi bank atau e-wallet Anda
                    </p>
                    <div className="bg-white p-3 rounded-lg inline-block">
                      <Image
                        src={config.qrisImageUrl}
                        alt={config.qrisLabel || 'QRIS Pembayaran Teater Dekik'}
                        width={224}
                        height={224}
                        unoptimized
                        className="h-52 w-52 object-contain"
                      />
                    </div>
                    <a
                      href={config.qrisImageUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-content-muted hover:text-content transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Buka gambar QRIS penuh
                    </a>
                  </div>
                )}

                {(!isQrisOrder || matchingAccounts.length > 0) && (
                  <div className="flex flex-col gap-2.5">
                    {isQrisOrder && (
                      <p className="text-xs text-content-subtle">
                        Atau transfer manual ke rekening / e-wallet berikut:
                      </p>
                    )}
                    {matchingAccounts.map((acc) => (
                      <div
                        key={acc.id}
                        className="mac-glass-subtle rounded-control p-4 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-content-subtle text-xs mb-1">
                            {acc.type === 'ewallet' ? 'Transfer E-Wallet' : 'Transfer ke'}
                          </p>
                          <p className="text-content font-semibold">{acc.label}</p>
                          <p className="text-content font-mono text-lg tracking-wider mt-1 break-all">
                            {acc.accountNumber}
                          </p>
                          <p className="text-content-muted text-xs mt-1">
                            a.n. {acc.accountHolder}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyAccount(acc.id, acc.accountNumber)}
                          aria-label={`Salin nomor ${acc.label}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-compact border border-line-subtle text-xs text-content-muted hover:text-content hover:border-line-strong transition-colors shrink-0 cursor-pointer"
                        >
                          {copiedAccountId === acc.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-success" />
                              Disalin
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Salin
                            </>
                          )}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <p className="text-content-subtle text-xs">
                  Jumlah transfer: <span className="text-content font-semibold">{formatPrice(order.total_amount)}</span>
                </p>
                <p className="text-content-subtle text-xs">
                  Setelah membayar, unggah bukti pembayaran di bawah atau konfirmasi ke WhatsApp Admin. Admin akan memverifikasi dalam 1×24 jam.
                </p>
              </div>

              {/* Upload Proof */}
              <div className="mt-4 space-y-3">
                {uploadError && (
                  <div className="p-3 rounded-control bg-danger-soft border border-danger-border text-danger text-xs">
                    {uploadError}
                  </div>
                )}

                {proofPreviewUrl && (
                  <div className="rounded-control border border-line-subtle bg-surface/60 p-3 flex items-center gap-3">
                    <Image
                      src={proofPreviewUrl}
                      alt="Pratinjau bukti pembayaran"
                      width={64}
                      height={64}
                      unoptimized
                      className="size-16 rounded-compact object-cover border border-line-subtle shrink-0"
                    />
                    <div className="min-w-0 text-xs">
                      <p className="font-medium text-content">
                        {uploading
                          ? 'Mengunggah bukti transfer...'
                          : 'Pratinjau Bukti Transfer'}
                      </p>
                      <p className="text-content-subtle mt-0.5">
                        {uploading
                          ? 'Mohon tunggu sebentar, gambar sedang dikompres & dikirim.'
                          : 'Bukti pembayaran tersimpan dan siap diverifikasi panitia.'}
                      </p>
                    </div>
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

                {whatsappConfirmUrl && (
                  <a
                    href={whatsappConfirmUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full px-6 py-3 rounded-control mac-control-surface text-content text-sm font-semibold hover:border-line-strong transition-all"
                  >
                    <MessageCircle className="w-4 h-4 text-success" />
                    Konfirmasi via WhatsApp Admin
                  </a>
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
              <div className="flex flex-col gap-5">
                {tickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="mac-glass-subtle rounded-control p-5 flex flex-col items-center text-center gap-4"
                  >
                    <div className="w-full flex items-center justify-between gap-3 border-b border-line-subtle pb-3 text-left">
                      <div className="min-w-0">
                        <p className="text-sm text-content font-semibold truncate">
                          {ticket.attendee_name}
                        </p>
                        <p className="text-xs text-content-subtle mt-0.5">
                          {ticket.ticket_tiers?.name}
                        </p>
                      </div>
                      <span className="text-nano text-content-subtle font-mono shrink-0">
                        {ticket.ticket_code}
                      </span>
                    </div>

                    <div className="p-4 bg-white rounded-panel shadow-elevated inline-flex items-center justify-center">
                      <QRCodeSVG
                        id={`ticket-qr-${ticket.ticket_code}`}
                        value={ticket.signed_qr_token || JSON.stringify({
                          ticket_code: ticket.ticket_code,
                          qr_hash: ticket.qr_code_hash,
                          id: ticket.id,
                        })}
                        size={240}
                        bgColor="#ffffff"
                        fgColor="#000000"
                        level="M"
                        className="w-[240px] h-[240px] max-w-full"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDownloadTicketQr(ticket.ticket_code)}
                      className="inline-flex items-center justify-center gap-2 min-h-11 px-5 py-2.5 rounded-control mac-control-surface text-xs font-semibold text-content hover:border-line-strong transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" />
                      Simpan Gambar QR
                    </button>

                    {ticket.is_checked_in && (
                      <div className="text-xs text-success flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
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
