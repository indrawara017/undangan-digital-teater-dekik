import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: {
    template: '%s — Teater Dekik',
    default: 'Autentikasi Admin — Teater Dekik',
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen min-h-dvh w-full flex flex-col items-center justify-center bg-page text-content p-4 sm:p-6 md:p-10 relative overflow-x-clip font-sans">
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 right-[-10%] w-[520px] h-[520px] rounded-pill bg-primary-soft/45 blur-[140px]" />
        <div className="absolute -bottom-40 left-[-10%] w-[460px] h-[460px] rounded-pill bg-glass-subtle blur-[120px]" />
      </div>

      <div className="relative z-10 w-full flex flex-col items-center justify-center gap-6">
        {children}

        <footer className="text-center text-xs text-content-subtle px-6 space-y-0.5">
          <p>&copy; {new Date().getFullYear()} Undangan Digital Teater Dekik.</p>
          <p className="opacity-75">Development by Indra Wardana.</p>
        </footer>
      </div>
    </div>
  );
}
