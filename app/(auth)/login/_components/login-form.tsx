'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Button, Input, Label } from '@/app/components/ui';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';

export function LoginForm({ className, ...props }: React.ComponentProps<'div'>) {
  const router = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active && data.session) {
        router.replace('/admin');
      }
    });
    return () => {
      active = false;
    };
  }, [router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg('');

    if (!username) {
      setErrorMsg('Username tidak boleh kosong');
      setLoading(false);
      return;
    }
    if (!password) {
      setErrorMsg('Password tidak boleh kosong');
      setLoading(false);
      return;
    }
    if (username.includes(' ')) {
      setErrorMsg('Username tidak valid');
      setLoading(false);
      return;
    }

    const dummyEmail = `${username}@teaterdekik.local`;

    const { error } = await supabase.auth.signInWithPassword({ email: dummyEmail, password });
    if (error) {
      setErrorMsg('Username atau password salah');
    } else {
      router.push('/admin');
    }
    setLoading(false);
  };

  return (
    <div className={`flex flex-col gap-6 ${className || ''}`} {...props}>
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="mac-glass-elevated rounded-window overflow-hidden"
      >
        <div className="p-5 sm:p-8">
          <div className="text-center mb-6 space-y-1.5">
            <h1 className="text-xl font-semibold text-content tracking-tight">Selamat Datang di Belakang Panggung</h1>
            <p className="text-sm text-content-muted">
              Masuk ke Undangan Digital Teater Dekik
            </p>
          </div>

          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              className="bg-danger-soft border border-danger-border text-danger text-xs text-center p-3 rounded-control mb-4"
            >
              {errorMsg}
            </motion.div>
          )}

          <form onSubmit={handleAuth} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="login-username">Username</Label>
              <Input
                id="login-username"
                type="text"
                placeholder="Masukkan Username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <span className="text-xs text-content-subtle cursor-not-allowed">
                  Lupa password?
                </span>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Masukkan Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  className="pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-content-muted hover:text-content transition-colors focus:outline-none cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="w-full h-11 mt-2"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-pill animate-spin" />
              ) : (
                'Masuk'
              )}
            </Button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
