'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { X, Camera, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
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

  const onScanDecoded = useCallback(async (decodedText: string) => {
    if (isProcessingRef.current) return;
    isProcessingRef.current = true;

    try {
      const rawScanned = decodedText.trim();
      const res = await onCheckIn(rawScanned);

      if (res.success) {
        if (res.alreadyCheckedIn) {
          setScanResult({
            type: 'warning',
            title: `Tamu Sudah Check-In!`,
            subtitle: `${res.guestName || 'Tamu'} (${res.category || 'Umum'}) - Tiket sudah pernah di-scan sebelumnya.`,
          });
        } else {
          setScanResult({
            type: 'success',
            title: `CHECK-IN BERHASIL!`,
            subtitle: `Selamat datang, ${res.guestName || 'Tamu'} (${res.category || 'Umum'})${res.warning ? ` • ${res.warning}` : ''}`,
          });
        }
      } else {
        setScanResult({
          type: 'error',
          title: `Tiket Tidak Valid / Ditolak`,
          subtitle: res.message || 'QR Code tidak valid atau tidak terdaftar.',
        });
      }
    } catch (err: unknown) {
      setScanResult({
        type: 'error',
        title: `Gagal Memproses Tiket`,
        subtitle: err instanceof Error ? err.message : 'Terjadi kesalahan sistem.',
      });
    } finally {
      setTimeout(() => {
        isProcessingRef.current = false;
      }, 2500);
    }
  }, [onCheckIn]);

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
          // ignore scan frame errors
        }
      );
    } catch (err: unknown) {
      console.error('Kamera gagal diakses:', err);
      setScanResult({
        type: 'error',
        title: 'Kamera Tidak Dapat Diberikan Akses',
        subtitle: 'Pastikan Anda telah memberikan izin kamera pada peramban/HP Anda.',
      });
    }
  }, [onScanDecoded, stopScanner]);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        setScanResult(null);
        startScanner();
      }, 300);
      return () => {
        clearTimeout(timer);
        stopScanner();
      };
    }

    stopScanner();
  }, [isOpen, startScanner, stopScanner]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-backdrop backdrop-blur-md">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          className="mac-glass-elevated relative w-full max-w-md rounded-t-window sm:rounded-panel overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="p-4 border-b border-line flex items-center justify-between bg-glass-subtle">
            <div className="flex items-center gap-2">
              <Camera className="w-5 h-5 text-success" />
              <h3 className="text-sm font-semibold tracking-wide text-content">Pemindai E-Tiket QR</h3>
            </div>
            <button
              type="button"
              aria-label="Tutup pemindai QR"
              onClick={() => {
                setScanResult(null);
                stopScanner();
                onClose();
              }}
              className="p-1.5 rounded-pill bg-glass-subtle hover:bg-glass-hover text-content-muted hover:text-content transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scanner Body */}
          <div className="p-6 flex flex-col items-center justify-center relative min-h-[320px]">
            <div className="w-full max-w-[280px] overflow-hidden rounded-control border-2 border-line bg-surface-sunken relative">
              <div id={scannerContainerId} className="w-full h-full" />
            </div>

            <p className="text-xs text-content-muted mt-4 text-center">
              Arahkan kamera HP ke QR Code pada E-Tiket tamu untuk check-in.
            </p>

            <AnimatePresence>
              {scanResult && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className={`mt-4 w-full p-4 rounded-control border text-center flex flex-col items-center gap-2 shadow-elevated transition-all ${
                    scanResult.type === 'success'
                      ? 'bg-success-soft border-success-border text-success'
                      : scanResult.type === 'warning'
                      ? 'bg-warning-soft border-warning-border text-warning'
                      : 'bg-danger-soft border-danger-border text-danger'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    {scanResult.type === 'success' && <CheckCircle2 className="w-6 h-6 text-success animate-bounce" />}
                    {scanResult.type === 'warning' && <AlertTriangle className="w-6 h-6 text-warning" />}
                    {scanResult.type === 'error' && <XCircle className="w-6 h-6 text-danger" />}
                    <span className="font-bold text-sm uppercase tracking-wider">{scanResult.title}</span>
                  </div>
                  {scanResult.subtitle && (
                    <p className="text-xs opacity-90 font-light">{scanResult.subtitle}</p>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer */}
          <div className="p-4 border-t border-line bg-glass-subtle flex justify-between items-center text-xs text-content-muted">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-pill bg-success-solid animate-pulse" />
              Scanner Aktif
            </span>
            <button
              type="button"
              onClick={() => {
                setScanResult(null);
                startScanner();
              }}
              className="flex items-center gap-1 text-content-secondary hover:text-content transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Reset View
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
