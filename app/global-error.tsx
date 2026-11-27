'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';
import './globals.css';

export default function GlobalError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error('[GlobalError]', error);
  }, [error]);

  return (
    <html lang="id" className="dark">
      <body className="min-h-screen bg-page text-content flex items-center justify-center p-6 font-sans antialiased">
        <div className="mac-glass-elevated max-w-md w-full rounded-window p-7 sm:p-8 text-center space-y-5 shadow-elevated">
          <div className="w-12 h-12 rounded-panel bg-danger-soft border border-danger-border text-danger flex items-center justify-center mx-auto">
            <AlertTriangle className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <h1 className="font-cormorant text-2xl font-bold text-content">
              Terjadi Gangguan Sistem
            </h1>
            <p className="text-xs sm:text-sm text-content-muted leading-relaxed">
              Aplikasi mengalami kendala tak terduga saat memuat halaman. Silakan coba muat ulang.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => unstable_retry()}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-control bg-primary text-primary-foreground text-xs sm:text-sm font-semibold hover:bg-primary-strong transition-colors shadow-primary cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Coba Lagi</span>
            </button>
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-control mac-control-surface hover:bg-glass-hover text-xs sm:text-sm font-medium text-content transition-colors"
            >
              <Home className="w-4 h-4" />
              <span>Ke Beranda</span>
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
