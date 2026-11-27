import type { Metadata } from 'next';
import Image from 'next/image';
import { LoginForm } from './_components';

export const metadata: Metadata = {
  title: 'Masuk Admin',
};

export default function LoginPage() {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4 sm:gap-6">
      <div className="flex items-center gap-3 self-center text-content">
        <div className="relative w-11 h-11 flex items-center justify-center overflow-hidden rounded-pill ring-1 ring-line bg-surface">
          <Image
            src="/logo.png"
            alt="Teater Dekik Logo"
            width={64}
            height={64}
            className="object-cover rounded-pill"
            priority
          />
        </div>
        <span className="text-xl font-semibold tracking-wide font-cormorant">Teater Dekik</span>
      </div>

      <LoginForm />
    </div>
  );
}
