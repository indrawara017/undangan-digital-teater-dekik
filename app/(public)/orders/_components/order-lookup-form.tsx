'use client';

import { useState, useSyncExternalStore, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Search, Ticket, ArrowRight, Loader2, HelpCircle, History, X } from 'lucide-react';
import {
  clearLastOrderNumber,
  getLastOrderNumber,
} from '@/lib/client-storage';
import { Button, Input, Label } from '@/app/components/ui';

function subscribeLastOrder(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  window.addEventListener('teater-dekik:last-order-change', onStoreChange);
  return () => {
    window.removeEventListener('storage', onStoreChange);
    window.removeEventListener('teater-dekik:last-order-change', onStoreChange);
  };
}

interface OrderLookupFormProps {
  initialQuery?: string;
  errorMessage?: string | null;
}

export function OrderLookupForm({
  initialQuery = '',
  errorMessage = null,
}: OrderLookupFormProps) {
  const router = useRouter();
  const [orderCode, setOrderCode] = useState(initialQuery);
  const [clientError, setClientError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const lastOrderNumber = useSyncExternalStore(
    subscribeLastOrder,
    getLastOrderNumber,
    () => null,
  );

  const handleDismissLastOrder = () => {
    clearLastOrderNumber();
    window.dispatchEvent(new Event('teater-dekik:last-order-change'));
  };

  const displayedError = clientError || errorMessage;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = orderCode.trim().toUpperCase();
    if (!normalized) {
      setClientError('Masukkan nomor pesanan Anda terlebih dahulu.');
      return;
    }

    setClientError(null);
    startTransition(() => {
      router.push(`/orders?q=${encodeURIComponent(normalized)}`);
    });
  };

  return (
    <div className="min-h-dvh pt-24 sm:pt-28 pb-16">
      <div className="max-w-lg mx-auto px-4 sm:px-6">
        <header className="text-center mb-8 sm:mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-pill border border-primary-border bg-primary-soft text-primary-content text-micro font-medium uppercase tracking-widest mb-4">
            <Ticket className="w-3.5 h-3.5 text-primary" />
            <span>Status & E-Tiket</span>
          </div>
          <h1 className="font-cinzel text-2xl sm:text-4xl font-bold text-content tracking-tight">
            Cek Pesanan Tiket
          </h1>
          <p className="text-xs sm:text-sm text-content-muted mt-3 leading-relaxed">
            Masukkan nomor pesanan untuk mengunggah bukti transfer atau menampilkan kode QR E-Tiket Anda saat masuk venue.
          </p>
        </header>

        {lastOrderNumber && (
          <div className="mb-5 mac-glass rounded-panel p-4 flex items-center justify-between gap-3 border border-primary-border">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-10 rounded-compact bg-primary-soft text-primary flex items-center justify-center shrink-0">
                <History className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] uppercase tracking-wider text-content-muted">
                  Pesanan Terakhir di Perangkat Ini
                </p>
                <p className="font-mono text-sm font-semibold text-content truncate">
                  {lastOrderNumber}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                href={`/orders/${encodeURIComponent(lastOrderNumber)}`}
                className="inline-flex items-center gap-1.5 min-h-11 px-3.5 rounded-control bg-inverse text-inverse-foreground text-xs font-semibold hover:bg-inverse-hover transition-colors"
              >
                <span>Buka</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleDismissLastOrder}
                aria-label="Hapus riwayat nomor pesanan terakhir"
                className="inline-flex items-center justify-center size-11 rounded-control text-content-subtle hover:text-content hover:bg-glass-hover transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        <div className="mac-glass-elevated rounded-window p-5 sm:p-8 shadow-elevated">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
              <Label htmlFor="order-code">Nomor Pesanan</Label>
              <div className="relative">
                <Search className="w-4 h-4 text-content-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <Input
                  id="order-code"
                  type="text"
                  value={orderCode}
                  onChange={(e) => {
                    setOrderCode(e.target.value);
                    if (clientError) setClientError(null);
                  }}
                  placeholder="Contoh: ORD-2611-A1B2C3"
                  className="pl-10 font-mono uppercase tracking-wider"
                  autoComplete="off"
                />
              </div>
              <p className="text-micro text-content-subtle">
                Nomor pesanan tercantum setelah Anda menyelesaikan formulir checkout tiket.
              </p>
            </div>

            {displayedError && (
              <div
                role="alert"
                className="rounded-control border border-danger-border bg-danger-soft px-3.5 py-2.5 text-xs text-danger"
              >
                {displayedError}
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isPending}
              className="w-full"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Mencari Pesanan...</span>
                </>
              ) : (
                <>
                  <span>Lihat Status & E-Tiket</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </Button>
          </form>

          <div className="mt-6 pt-5 border-t border-line-subtle flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-content-muted">
            <Link
              href="/events"
              className="hover:text-content transition-colors underline underline-offset-4"
            >
              Belum punya tiket? Lihat pementasan
            </Link>
            <Link
              href="/faq#kontak"
              className="inline-flex items-center gap-1.5 text-content-subtle hover:text-content transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Bantuan Panitia</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
