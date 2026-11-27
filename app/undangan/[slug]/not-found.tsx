import Link from 'next/link';
import { Home, Ticket } from 'lucide-react';

export default function InvitationNotFound() {
  return (
    <div className="min-h-screen bg-page text-content flex items-center justify-center p-6">
      <div className="w-full max-w-md mac-glass-elevated rounded-window p-6 sm:p-8 text-center border border-line">
        <p className="text-nano uppercase tracking-[0.25em] text-content-subtle mb-2">
          Teater Dekik
        </p>
        <h1 className="font-cormorant text-2xl sm:text-3xl font-semibold text-content">
          Undangan Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-content-muted leading-relaxed">
          Tautan undangan tidak valid atau masa berlaku pementasan telah berakhir. Pastikan Anda membuka tautan lengkap dari panitia.
        </p>

        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/events"
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-control bg-inverse text-inverse-foreground text-sm font-semibold hover:bg-inverse-hover transition-all shadow-control"
          >
            <Ticket className="w-4 h-4" />
            Lihat Pementasan
          </Link>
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
