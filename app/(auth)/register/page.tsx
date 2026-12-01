import type { Metadata } from 'next';
import { AuthForm } from '../login/_components';
import { RegisterClosedCard } from './_components';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pendaftaran Admin',
};

export default function RegisterPage() {
  const allowRegistration = process.env.ALLOW_ADMIN_REGISTRATION === 'true';

  if (allowRegistration) {
    return <AuthForm isRegister embedded />;
  }

  return <RegisterClosedCard />;
}
