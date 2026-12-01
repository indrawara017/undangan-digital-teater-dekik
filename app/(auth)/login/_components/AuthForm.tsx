'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button } from '@/app/components/ui/Button';
import { Mail, Lock, Theater, Eye, EyeOff } from 'lucide-react';
import { useRouter } from 'next/navigation';

export function AuthForm({
  isRegister,
  embedded = false,
}: {
  isRegister: boolean;
  embedded?: boolean;
}) {
  const router = useRouter();
  const [isRegisterMode, setIsRegisterMode] = useState(isRegister);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [logoError, setLogoError] = useState(false);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const logoUrl = `${supabaseUrl}/storage/v1/object/public/assets/global/app-logo.png`;

  const switchAuthPage = () => {
    setEmail('');
    setPassword('');
    setIsRegisterMode(!isRegisterMode);
    router.push(isRegisterMode ? '/login' : '/register');
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (isRegisterMode) {
      if (!email || !password) {
        setLoading(false);
        return;
      }

      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        alert("Format email tidak valid");
        setLoading(false);
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/admin`
        }
      });
      if (error) {
        alert(error.message);
      } else {
        alert("Registrasi berhasil");
        setEmail('');
        setPassword('');
        setIsRegisterMode(false);
      }
    } else {
      if (!email) {
        alert("Email tidak boleh kosong");
        setLoading(false);
        return;
      }
      if (!password) {
        alert("Password tidak boleh kosong");
        setLoading(false);
        return;
      }
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      const isEmailValid = emailRegex.test(email);
      const isPasswordValid = password.length >= 8;
      if (!isEmailValid || !isPasswordValid) {
        alert("Email atau password tidak valid");
        setLoading(false);
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        alert("Email atau password tidak valid");
      } else {
        alert("Berhasil login");
        router.push('/admin');
      }
    }
    setLoading(false);
  };

  const cardContent = (
    <div className="w-full max-w-md relative z-10">
      <div className="mac-glass-elevated rounded-window overflow-hidden relative">
          <div className="absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-transparent via-line-strong to-transparent" />
          <div className="p-8 md:p-10">
            <div className="flex justify-center">
              <div className="w-20 h-20 flex items-center justify-center overflow-hidden p-2">
                {!logoError ? (
                  <img
                    src={logoUrl}
                    alt="Logo Teater"
                    className="w-full h-full object-contain"
                    onError={() => setLogoError(true)}
                  />
                ) : (
                  <Theater className="w-8 h-8 text-content-secondary" />
                )}
              </div>
            </div>
            <div className="text-center mb-4">
              <h1 className="text-3xl md:text-4xl font-cormorant font-medium tracking-wide text-content">Teater Dekik</h1>
              <div className="h-5 flex justify-center items-center">
                <p className="text-sm text-content-muted font-light">
                  {isRegisterMode ? 'Daftar Akun Admin Baru' : 'Masuk ke Panel Manajemen Undangan'}
                </p>
              </div>
            </div>
            <form
              onSubmit={handleAuth}
              className="flex flex-col gap-3"
              autoComplete="off"
            >
              <div aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', opacity: 0, pointerEvents: 'none' }}>
                <input type="text" name="username" tabIndex={-1} autoComplete="username" />
                <input type="password" name="password" tabIndex={-1} autoComplete="new-password" />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-content-secondary">
                  Email
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Mail className="h-4 w-4 text-content-subtle group-focus-within:text-primary-content transition-colors" />
                  </div>
                  <input
                    type={isRegisterMode ? "text" : "email"}
                    name="admin-email-field"
                    placeholder="Alamat Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete="off"
                    readOnly
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    className="mac-control-surface w-full text-content text-sm rounded-control pl-11 pr-4 py-3 focus:outline-none focus:border-primary-border transition-all placeholder:text-content-subtle"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-content-secondary">
                  Kata Sandi
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 text-content-subtle group-focus-within:text-primary-content transition-colors" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    name="admin-password-field"
                    placeholder="Kata Sandi"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    readOnly
                    onFocus={(e) => e.target.removeAttribute('readonly')}
                    className="mac-control-surface w-full text-content text-sm rounded-control pl-11 pr-11 py-3 focus:outline-none focus:border-primary-border transition-all placeholder:text-content-subtle"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-4 flex items-center text-content-subtle hover:text-content transition-colors focus:outline-none cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              <Button
                type="submit"
                variant="primary"
                disabled={loading}
                className="w-full h-12 mt-2"
              >
                <span className="flex items-center justify-center gap-2">
                  {loading ? (
                    <>
                      <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-pill animate-spin" />
                      {isRegisterMode ? 'Mendaftarkan...' : 'Memeriksa Akses...'}
                    </>
                  ) : (
                    <>
                      {isRegisterMode ? 'Daftar Akun' : 'Masuk ke Dasbor'}
                    </>
                  )}
                </span>
              </Button>
              <div className="text-center mt-2 h-6 flex justify-center items-center">
                <button
                  type="button"
                  onClick={switchAuthPage}
                  className="text-sm text-content-muted cursor-pointer hover:text-content transition-colors"
                >
                  {isRegisterMode
                    ? 'Sudah punya akun? Masuk di sini'
                    : 'Belum punya akun? Daftar di sini'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
  );

  if (embedded) {
    return cardContent;
  }

  return (
    <div className="min-h-dvh bg-page flex flex-col items-center justify-center p-6 font-sans text-content relative overflow-x-clip overflow-y-hidden">
      <div className="absolute inset-0 z-0 pointer-events-none">
        <div className="absolute -top-40 right-[-10%] w-[520px] h-[520px] rounded-pill bg-primary-soft/40 blur-[140px]" />
        <div className="absolute -bottom-40 left-[-10%] w-[460px] h-[460px] rounded-pill bg-glass-subtle blur-[120px]" />
      </div>
      {cardContent}
      <div className="mt-8 text-center text-xs text-content-subtle font-medium tracking-wide relative z-10">
        <p>&copy; {new Date().getFullYear()} Undangan Digital Teater Dekik.</p>
        <p className="mt-1 opacity-70">Development by Indra Wardana.</p>
      </div>
    </div>
  );
}
