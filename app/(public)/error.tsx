'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, Home, RotateCcw } from 'lucide-react';

export default function PublicError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error('Public route error:', error);
  }, [error]);

  return (
    <div className="min-h-[75vh] bg-stage-noir text-stage-noir-ink flex items-center justify-center px-4 pt-24 pb-16">
      <div className="w-full max-w-md mac-glass-elevated rounded-window p-6 sm:p-8 text-center border border-line">
        <div className="w-12 h-12 mx-auto mb-4 rounded-panel bg-danger-soft border border-danger-border flex items-center justify-center">
          <AlertTriangle className="w-6 h-6 text-danger" />
        </div>
        <h1 className="text-lg font-semibold tracking-tight text-content">
          Halaman gagal dimuat
        </h1>
        <p className="mt-2 text-sm text-content-muted leading-relaxed">
          Terjadi gangguan sementara saat mengambil data pertunjukan. Silakan muat ulang halaman atau kembali ke beranda.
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
