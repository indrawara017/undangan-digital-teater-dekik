import Link from 'next/link';

export function MissingInvitationView({ guestName }: { guestName: string }) {
  return (
    <div className="min-h-dvh bg-page text-content flex items-center justify-center p-6 text-center font-sans relative overflow-x-clip overflow-y-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary-soft rounded-pill blur-[100px] pointer-events-none" />
      <div className="relative z-10 max-w-md w-full p-8 rounded-panel mac-glass-elevated shadow-elevated">
        <h1 className="text-2xl font-bold font-cormorant mb-3 text-content">
          Halo, {guestName}
        </h1>
        <p className="text-content-muted text-sm leading-relaxed mb-6">
          Undangan pementasan ini tidak ditemukan atau belum tersedia.
        </p>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-2.5 rounded-control bg-primary hover:bg-primary-strong text-primary-foreground text-sm font-semibold transition-all duration-200 shadow-primary"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </div>
  );
}
