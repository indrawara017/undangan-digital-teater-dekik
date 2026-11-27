import type { Metadata } from 'next';
import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { AuthForm } from '../login/AuthForm';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pendaftaran Admin',
};

export default function RegisterPage() {
  const allowRegistration = process.env.ALLOW_ADMIN_REGISTRATION === 'true';

  if (allowRegistration) {
    return <AuthForm isRegister embedded />;
  }

  return (
    <div className="mac-glass-elevated max-w-md w-full rounded-window p-8 text-center space-y-5">
      <div className="w-12 h-12 rounded-panel bg-warning-soft border border-warning-border text-warning flex items-center justify-center mx-auto">
        <ShieldAlert className="w-6 h-6" />
      </div>
      <div className="space-y-2">
        <h1 className="text-xl font-semibold tracking-tight text-content">Pendaftaran Admin Ditutup</h1>
        <p className="text-sm text-content-muted leading-relaxed">
          Pendaftaran akun admin publik dinonaktifkan demi keamanan sistem. Silakan hubungi administrator utama untuk akses dasbor.
        </p>
      </div>
      <Link
        href="/login"
        className="inline-flex items-center justify-center w-full py-2.5 px-4 rounded-control bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary-strong transition-colors shadow-primary"
      >
        Ke Halaman Login
      </Link>
    </div>
  );
}
