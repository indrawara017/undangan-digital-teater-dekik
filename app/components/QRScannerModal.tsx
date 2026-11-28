'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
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
import type { InvitationItem } from '@/lib/types';

interface CheckInResponse {
  success: boolean;
  message: string;
  guestName?: string;
  category?: string;
  alreadyCheckedIn?: boolean;
  warning?: string;
}

interface QRScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  invitations?: InvitationItem[];
  onCheckIn: (invitationId: string) => Promise<CheckInResponse>;
}

export function QRScannerModal({ isOpen, onClose, onCheckIn }: QRScannerModalProps) {
  const [scanResult, setScanResult] = useState<{
    type: 'success' | 'warning' | 'error';
    title: string;
    subtitle?: string;
  } | null>(null);

  const html5QrCodeRef = useRef<Html5Qrcode | null>(null);
  const scannerContainerId = 'qr-reader-container';
  const isProcessingRef = useRef(false);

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
      if (isProcessingRef.current) return;
      isProcessingRef.current = true;

      try {
        const rawScanned = decodedText.trim();
        const res = await onCheckIn(rawScanned);

        if (res.success) {
          if (res.alreadyCheckedIn) {
            setScanResult({
              type: 'warning',
              title: 'Tamu Sudah Check-In',
              subtitle: `${res.guestName || 'Tamu'} (${res.category || 'Umum'}) sudah pernah dipindai sebelumnya.`,
            });
          } else {
            setScanResult({
              type: 'success',
              title: 'Check-In Berhasil',
              subtitle: `Selamat datang, ${res.guestName || 'Tamu'} (${res.category || 'Umum'})${
                res.warning ? ` • ${res.warning}` : ''
              }`,
            });
          }
        } else {
          setScanResult({
            type: 'error',
            title: 'Tiket Tidak Valid',
            subtitle: res.message || 'QR Code tidak valid atau tidak terdaftar.',
          });
        }
      } catch (err: unknown) {
        setScanResult({
          type: 'error',
          title: 'Gagal Memproses Tiket',
          subtitle: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
        });
      } finally {
        setTimeout(() => {
          isProcessingRef.current = false;
        }, 2500);
      }
    },
    [onCheckIn]
  );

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
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0,
        },
        onScanDecoded,
        () => {
          // ignore scan frame errors
        }
      );
    } catch (err: unknown) {
      console.error('Kamera gagal diakses:', err);
      setScanResult({
        type: 'error',
        title: 'Kamera Tidak Dapat Diakses',
        subtitle: 'Pastikan izin kamera sudah diaktifkan pada browser atau perangkat.',
      });
    }
  }, [onScanDecoded, stopScanner]);

  useEffect(() => {
    if (!isOpen) {
      void stopScanner();
      return;
    }

    const timer = setTimeout(() => {
      setScanResult(null);
      void startScanner();
    }, 250);

    return () => {
      clearTimeout(timer);
      void stopScanner();
    };
  }, [isOpen, startScanner, stopScanner]);

  const handleClose = () => {
    setScanResult(null);
    void stopScanner();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <Camera className="size-4 text-success shrink-0" />
            <DialogTitle>Pemindai E-Tiket QR</DialogTitle>
          </div>
          <DialogDescription>
            Arahkan kamera ke kode QR pada e-tiket atau undangan tamu untuk check-in.
          </DialogDescription>
        </DialogHeader>

        <DialogBody className="flex flex-col items-center">
          <div className="w-full max-w-[260px] aspect-square overflow-hidden rounded-xl border bg-muted/30">
            <div id={scannerContainerId} className="w-full h-full" />
          </div>

          {scanResult && (
            <div
              className={`w-full rounded-lg border p-3.5 text-center flex flex-col items-center gap-1.5 ${
                scanResult.type === 'success'
                  ? 'bg-success-soft border-success-border text-success'
                  : scanResult.type === 'warning'
                  ? 'bg-warning-soft border-warning-border text-warning'
                  : 'bg-destructive/5 border-destructive/30 text-destructive'
              }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-semibold">
                {scanResult.type === 'success' && <CheckCircle2 className="size-4 shrink-0" />}
                {scanResult.type === 'warning' && <AlertTriangle className="size-4 shrink-0" />}
                {scanResult.type === 'error' && <XCircle className="size-4 shrink-0" />}
                <span>{scanResult.title}</span>
              </div>
              {scanResult.subtitle && (
                <p className="text-xs opacity-90">{scanResult.subtitle}</p>
              )}
            </div>
          )}
        </DialogBody>

        <DialogFooter className="sm:justify-between sm:items-center">
          <Badge variant="outline" className="w-fit gap-1.5 text-xs font-normal">
            <span className="size-2 rounded-full bg-success-solid" />
            <span>Kamera Siap</span>
          </Badge>

          <div className="flex flex-col-reverse sm:flex-row gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              className="cursor-pointer"
            >
              Tutup
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                setScanResult(null);
                void startScanner();
              }}
              className="cursor-pointer"
            >
              <RefreshCw />
              <span>Reset Kamera</span>
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
