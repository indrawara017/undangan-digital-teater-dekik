'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function InvitationError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error('VIP invitation error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-page text-content flex items-center justify-center p-6">
      <div className="w-full max-w-md mac-glass-elevated rounded-window p-6 sm:p-8 text-center border border-line">
        <div className="w-12 h-12 mx-auto mb-4 rounded-panel bg-danger-soft border border-danger-border flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-danger" />
        </div>
        <p className="text-nano uppercase tracking-[0.25em] text-content-subtle mb-2">
          Undangan Digital VIP
        </p>
        <h1 className="font-cormorant text-2xl sm:text-3xl font-semibold text-content">
          Undangan gagal dimuat
        </h1>
        <p className="mt-2 text-sm text-content-muted leading-relaxed">
          Koneksi sempat terputus saat membuka kartu undangan Anda. Silakan coba muat ulang.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => unstable_retry()}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-control bg-inverse text-inverse-foreground text-sm font-semibold hover:bg-inverse-hover transition-all shadow-control cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            Muat Ulang
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-control mac-control-surface text-sm font-medium text-content-secondary hover:text-content transition-colors"
          >
            <Home className="w-4 h-4" />
            Ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
