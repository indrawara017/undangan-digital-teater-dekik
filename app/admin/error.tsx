'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, LayoutDashboard, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export default function AdminError({
  error,
  reset,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  reset?: () => void;
  unstable_retry?: () => void;
}) {
  useEffect(() => {
    console.error('Admin route error:', error);
  }, [error]);

  const handleRetry = () => {
    if (unstable_retry) unstable_retry();
    else if (reset) reset();
    else window.location.reload();
  };

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md text-center">
        <CardContent className="pt-6 pb-6 space-y-4">
          <div className="mx-auto flex size-12 items-center justify-center rounded-lg border border-danger-border bg-danger-soft text-danger">
            <AlertTriangle className="size-6" />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-lg font-semibold tracking-tight text-foreground">
              Terjadi kesalahan di panel admin
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              Data untuk halaman ini gagal dimuat atau diproses. Silakan coba muat ulang atau kembali ke beranda admin.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-2">
            <Button type="button" onClick={handleRetry} className="w-full sm:w-auto cursor-pointer">
              <RotateCcw />
              <span>Coba Lagi</span>
            </Button>
            <Button variant="outline" asChild className="w-full sm:w-auto">
              <Link href="/admin">
                <LayoutDashboard />
                <span>Dasbor Utama</span>
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
