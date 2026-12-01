'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Keyboard, RefreshCw, Send, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/ui/status-badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getCheckInStatusGuidance,
  type CheckInApiResult,
} from '@/lib/checkin-client';
import type { InvitationItem } from '@/lib/types';

export type CheckInResponse = CheckInApiResult;

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitations?: InvitationItem[];
  onCheckIn: (invitationId: string) => Promise<CheckInResponse>;
  autoDismissMs?: number;
}

interface ScanOverlayState {
  tone: 'success' | 'warning' | 'error';
  title: string;
  guestName?: string;
  category?: string;
  explanation: string;
  action: string;
}

const OVERLAY_STYLES: Record<ScanOverlayState['tone'], string> = {
  success: 'bg-emerald-600/95 text-white',
  warning: 'bg-amber-400/95 text-zinc-950',
  error: 'bg-red-600/95 text-white',
};

export function QRScannerModal({
  isOpen,
  onClose,
  onCheckIn,
  autoDismissMs = 2500,
}: QRScannerModalProps) {
  const [scanOverlay, setScanOverlay] = useState<ScanOverlayState | null>(null);
  const [manualCode, setManualCode] = useState('');
  const [submittingManual, setSubmittingManual] = useState(false);
  const [scanCount, setScanCount] = useState(0);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = 'qr-reader-container';
  const isProcessingRef = useRef(false);
  const dismissTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearDismissTimer = useCallback(() => {
    if (dismissTimerRef.current) {
      clearTimeout(dismissTimerRef.current);
      dismissTimerRef.current = null;
    }
  }, []);

  const dismissOverlayNow = useCallback(() => {
    clearDismissTimer();
    setScanOverlay(null);
    isProcessingRef.current = false;
  }, [clearDismissTimer]);

  const stopScanner = useCallback(async () => {
    if (html5QrCodeRef.current && html5QrCodeRef.current.isScanning) {
      try {
        await html5QrCodeRef.current.stop();
        html5QrCodeRef.current.clear();
      } catch (err) {
        console.error('Error stopping scanner:', err);
      }
    }
  }, []);

  const onScanDecoded = useCallback(
    async (decodedText: string) => {
      const rawScanned = decodedText.trim();
      if (!rawScanned || isProcessingRef.current) return;
      isProcessingRef.current = true;
      clearDismissTimer();

      try {
        const res = await onCheckIn(rawScanned);
        const guidance = getCheckInStatusGuidance(res);

        if (res.success && !res.alreadyCheckedIn) {
          setScanCount((prev) => prev + 1);
        }

        setScanOverlay({
          tone: guidance.tone,
          title: guidance.title,
          guestName: res.guestName,
          category: res.category,
          explanation: guidance.explanation,
          action: guidance.action,
        });
      } catch (err: unknown) {
        setScanOverlay({
          tone: 'error',
          title: 'Gagal Memproses Tiket',
          explanation:
            err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
          action: 'Periksa koneksi internet perangkat lalu coba pindai ulang.',
        });
      } finally {
        dismissTimerRef.current = setTimeout(() => {
          setScanOverlay(null);
          isProcessingRef.current = false;
          dismissTimerRef.current = null;
        }, autoDismissMs);
      }
    },
    [onCheckIn, autoDismissMs, clearDismissTimer],
  );

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (!code || submittingManual) return;
    setSubmittingManual(true);
    setManualCode('');
    try {
      await onScanDecoded(code);
    } finally {
      setSubmittingManual(false);
    }
  };

  const startScanner = useCallback(async () => {
    try {
      if (html5QrCodeRef.current) {
        await stopScanner();
      }

      const html5QrCode = new Html5Qrcode(scannerContainerId);
      html5QrCodeRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0,
        },
        onScanDecoded,
        () => {
          // Abaikan frame tanpa QR
        },
      );
    } catch (err: unknown) {
      console.error('Kamera gagal diakses:', err);
      setScanOverlay({
        tone: 'error',
        title: 'Kamera Tidak Dapat Diakses',
        explanation:
          'Izin kamera ditolak atau kamera sedang digunakan aplikasi lain.',
        action:
          'Aktifkan izin kamera browser atau gunakan input kode manual di bagian bawah.',
      });
    }
  }, [onScanDecoded, stopScanner]);

  useEffect(() => {
    if (!isOpen) {
      clearDismissTimer();
      isProcessingRef.current = false;
      void stopScanner();
      return;
    }

    const timer = setTimeout(() => {
      setScanOverlay(null);
      void startScanner();
    }, 250);

    return () => {
      clearTimeout(timer);
      clearDismissTimer();
      isProcessingRef.current = false;
      void stopScanner();
    };
  }, [isOpen, startScanner, stopScanner, clearDismissTimer]);

  const handleClose = () => {
    clearDismissTimer();
    isProcessingRef.current = false;
    setScanOverlay(null);
    void stopScanner();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="fixed inset-0 top-0 left-0 translate-x-0 translate-y-0 w-screen max-w-none sm:max-w-none h-dvh max-h-dvh rounded-none border-0 p-0 bg-stage-noir text-stage-noir-ink flex flex-col overflow-hidden"
      >
        {/* Top Bar */}
        <DialogHeader className="flex-row items-center justify-between gap-3 border-b border-stage-noir-line bg-stage-noir/95 px-4 py-3 text-left shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Camera className="size-4 text-success shrink-0" />
              <DialogTitle className="text-base text-stage-noir-ink truncate">
                Pemindai E-Tiket QR
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-stage-noir-muted mt-0.5 hidden sm:block">
              Pemindaian berulang aktif — arahkan kamera ke QR tiket atau undangan VIP.
            </DialogDescription>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Badge
              variant="outline"
              className="border-stage-noir-line bg-stage-noir-surface text-stage-noir-ink text-xs tabular-nums"
            >
              {scanCount} masuk
            </Badge>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleClose}
              aria-label="Tutup pemindai"
              className="size-11 text-stage-noir-ink hover:bg-white/10 cursor-pointer"
            >
              <X className="size-5" />
            </Button>
          </div>
        </DialogHeader>

        {/* Main Viewport: Portrait (vertical) & Landscape (side-by-side) */}
        <div className="relative flex-1 min-h-0 flex flex-col landscape:flex-row lg:flex-row overflow-hidden">
          {/* Camera Feed Area */}
          <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black p-4">
            <div className="relative w-full max-w-[340px] landscape:max-w-[280px] lg:max-w-[420px] aspect-square overflow-hidden rounded-2xl border-2 border-white/25 bg-zinc-950 shadow-2xl">
              <div id={scannerContainerId} className="w-full h-full" />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-6 rounded-xl border-2 border-dashed border-primary/70"
              />
            </div>
          </div>

          {/* Right/Bottom Controls & Manual Input (Thumb-reachable on mobile) */}
          <div className="shrink-0 w-full landscape:w-80 lg:w-96 border-t landscape:border-t-0 landscape:border-l lg:border-t-0 lg:border-l border-stage-noir-line bg-stage-noir-surface/95 flex flex-col justify-between">
            <form
              onSubmit={handleManualSubmit}
              className="p-4 space-y-2.5"
              aria-label="Input kode tiket manual"
            >
              <label
                htmlFor="manual-ticket-code"
                className="flex items-center gap-1.5 text-xs font-medium text-stage-noir-muted"
              >
                <Keyboard className="size-3.5" />
                <span>Input Kode Manual (jika kamera terkendala)</span>
              </label>
              <div className="flex items-center gap-2">
                <Input
                  id="manual-ticket-code"
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Ketik kode TIK-... / token QR"
                  autoComplete="off"
                  className="min-h-11 bg-stage-noir border-stage-noir-line text-stage-noir-ink placeholder:text-stage-noir-muted font-mono text-sm"
                />
                <Button
                  type="submit"
                  disabled={!manualCode.trim() || submittingManual}
                  className="min-h-11 px-4 shrink-0 cursor-pointer"
                >
                  <Send className="size-4" />
                  <span className="sr-only sm:not-sr-only">Cek</span>
                </Button>
              </div>
            </form>

            <DialogFooter className="border-t border-stage-noir-line bg-stage-noir px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex-row items-center justify-between gap-2 sm:justify-between">
              <Badge
                variant="outline"
                className="w-fit gap-1.5 text-xs font-normal border-stage-noir-line text-stage-noir-ink"
              >
                <span className="size-2 rounded-full bg-success-solid" />
                <span>Kamera Siap</span>
              </Badge>

              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    dismissOverlayNow();
                    void startScanner();
                  }}
                  className="min-h-11 cursor-pointer"
                >
                  <RefreshCw className="size-4" />
                  <span>Reset Kamera</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClose}
                  className="min-h-11 border-stage-noir-line text-stage-noir-ink hover:bg-white/10 cursor-pointer"
                >
                  Tutup
                </Button>
              </div>
            </DialogFooter>
          </div>

          {/* Full-Viewport Colored Scan Result Overlay (Auto-dismiss 2.5s) */}
          {scanOverlay && (
            <button
              type="button"
              role="status"
              aria-live="assertive"
              onClick={dismissOverlayNow}
              className={`absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center cursor-pointer transition-opacity duration-200 ${OVERLAY_STYLES[scanOverlay.tone]}`}
            >
              <div className="max-w-lg space-y-4">
                <StatusBadge
                  status={scanOverlay.tone}
                  label={scanOverlay.title}
                  className="mx-auto border-current/30 bg-black/15 text-current text-sm px-3 py-1"
                />

                {scanOverlay.guestName && (
                  <p className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight break-words">
                    {scanOverlay.guestName}
                  </p>
                )}

                {scanOverlay.category && (
                  <p className="text-sm sm:text-base font-mono uppercase tracking-widest opacity-90">
                    {scanOverlay.category}
                  </p>
                )}

                <p className="text-base sm:text-lg font-medium leading-snug">
                  {scanOverlay.explanation}
                </p>

                <p className="rounded-xl bg-black/15 px-4 py-3 text-xs sm:text-sm font-medium leading-relaxed">
                  Saran tindakan: {scanOverlay.action}
                </p>

                <p className="text-xs opacity-75 pt-2">
                  Menutup otomatis... Ketuk layar untuk langsung pindai berikutnya.
                </p>
              </div>
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
