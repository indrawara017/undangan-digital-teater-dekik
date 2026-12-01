import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AuthForm } from '../../(auth)/login/_components';
import { supabase } from '@/lib/supabase';
import React from 'react';
import '@testing-library/jest-dom';
import { ToastProvider } from '@/app/components/Toast';

// Mock framer-motion to bypass animation delays in tests
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => <div {...props}>{children}</div>,
    p: ({ children, ...props }: React.HTMLAttributes<HTMLParagraphElement>) => <p {...props}>{children}</p>,
    span: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => <span {...props}>{children}</span>,
    button: ({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) => <button {...props}>{children}</button>,
  },
  AnimatePresence: ({ children }: { children?: React.ReactNode }) => <>{children}</>,
}));

// Mock Lucide icons
vi.mock('lucide-react', () => ({
  Mail: () => <span data-testid="mail-icon" />,
  Lock: () => <span data-testid="lock-icon" />,
  KeyRound: () => <span data-testid="key-icon" />,
  Theater: () => <span data-testid="theater-icon" />,
  Eye: () => <span data-testid="eye-icon" />,
  EyeOff: () => <span data-testid="eyeoff-icon" />,
  CheckCircle2: () => <span data-testid="check-circle-icon" />,
  XCircle: () => <span data-testid="x-circle-icon" />,
  X: () => <span data-testid="x-icon" />,
}));

// Mock next/navigation
export const mockPush = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: mockPush,
  }),
}));

// Mock Supabase client
vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: vi.fn(),
      signInWithPassword: vi.fn(),
    },
  },
}));

describe('Login Component', () => {
  const renderLogin = () => render(
    <ToastProvider>
      <AuthForm isRegister={false} />
    </ToastProvider>
  );

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('alert', vi.fn());
  });

  it('should render the login form by default', () => {
    renderLogin();
    
    expect(screen.getByPlaceholderText('Alamat Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Kata Sandi')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Masuk ke Dasbor/i })).toBeInTheDocument();
  });

  it('should toggle password visibility when eye icon is clicked', () => {
    renderLogin();
    const passwordInput = screen.getByPlaceholderText('Kata Sandi');
    expect(passwordInput).toHaveAttribute('type', 'password');

    // Click the toggle button (it's the button inside input container)
    const toggleButton = screen.getByRole('button', { name: '' }); // Lucide icon wrapper button
    fireEvent.click(toggleButton);

    expect(passwordInput).toHaveAttribute('type', 'text');
  });

  it('should toggle between Login and Register mode', () => {
    renderLogin();
    
    // Default mode is login
    expect(screen.getByText('Masuk ke Panel Manajemen Undangan')).toBeInTheDocument();
    const switchButton = screen.getByText('Belum punya akun? Daftar di sini');
    
    // Switch to register
    fireEvent.click(switchButton);
    expect(screen.getByText('Daftar Akun Admin Baru')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Daftar Akun/i })).toBeInTheDocument();

    // Switch back to login
    const switchBack = screen.getByText('Sudah punya akun? Masuk di sini');
    fireEvent.click(switchBack);
    expect(screen.getByText('Masuk ke Panel Manajemen Undangan')).toBeInTheDocument();
  });

  it('should handle successful login', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { user: { id: 'user-123' }, session: { access_token: 'token' } } as never,
      error: null,
    });

    renderLogin();
    
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'password123' } });
    
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));

    await waitFor(() => {
      expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({
        email: 'admin@teater.com',
        password: 'password123',
      });
      expect(window.alert).toHaveBeenCalledWith('Berhasil login');
      expect(mockPush).toHaveBeenCalledWith('/admin');
    });
  });

  it('should handle login failure and display error message', async () => {
    vi.mocked(supabase.auth.signInWithPassword).mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { message: 'Invalid login credentials' } as never,
    });

    renderLogin();
    
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'wrong-pass' } });
    
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));

    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Email atau password tidak valid');
    });
  });

  it('should handle successful registration and redirect to login view with success message', async () => {
    // Mock signUp success
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({
      data: { user: { id: 'new-user' }, session: null } as never,
      error: null,
    });

    renderLogin();
    
    // Switch to register
    fireEvent.click(screen.getByText('Belum punya akun? Daftar di sini'));
    
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'newadmin@teater.com' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'securepass' } });
    
    fireEvent.submit(screen.getByRole('button', { name: /Daftar Akun/i }));

    await waitFor(() => {
      expect(supabase.auth.signUp).toHaveBeenCalledWith({
        email: 'newadmin@teater.com',
        password: 'securepass',
        options: {
          emailRedirectTo: expect.stringContaining('/admin'),
        },
      });
      // Should redirect to Login View (shows 'Masuk ke Panel Manajemen Undangan')
      expect(screen.getByText('Masuk ke Panel Manajemen Undangan')).toBeInTheDocument();
      expect(window.alert).toHaveBeenCalledWith('Registrasi berhasil');
      expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled();
    });
  });

  it('should validate empty email in login view (T5)', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Email tidak boleh kosong');
    });
  });

  it('should validate empty email in register view (T1)', async () => {
    renderLogin();
    fireEvent.click(screen.getByText('Belum punya akun? Daftar di sini'));
    
    const emailInput = screen.getByPlaceholderText('Alamat Email');
    expect(emailInput).toHaveAttribute('required');

    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByRole('button', { name: /Daftar Akun/i }));
    
    await waitFor(() => {
      expect(window.alert).not.toHaveBeenCalled();
      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    });
  });

  it('should validate empty password in login view (T6)', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Password tidak boleh kosong');
    });
  });

  it('should validate empty password in register view (T2)', async () => {
    renderLogin();
    fireEvent.click(screen.getByText('Belum punya akun? Daftar di sini'));

    const passwordInput = screen.getByPlaceholderText('Kata Sandi');
    expect(passwordInput).toHaveAttribute('required');

    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.submit(screen.getByRole('button', { name: /Daftar Akun/i }));

    await waitFor(() => {
      expect(window.alert).not.toHaveBeenCalled();
      expect(supabase.auth.signUp).not.toHaveBeenCalled();
    });
  });

  it('should validate invalid email format in login view (T7)', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'invalid-email' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Email atau password tidak valid');
    });
  });

  it('should validate too short password in login view (T7)', async () => {
    renderLogin();
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'short' } });
    fireEvent.submit(screen.getByRole('button', { name: /Masuk ke Dasbor/i }));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Email atau password tidak valid');
    });
  });

  it('should validate invalid email format in register view (T3)', async () => {
    renderLogin();
    fireEvent.click(screen.getByText('Belum punya akun? Daftar di sini'));
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'invalid-email' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'password123' } });
    fireEvent.submit(screen.getByRole('button', { name: /Daftar Akun/i }));
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalledWith('Format email tidak valid');
    });
  });

  it('should not block registration on client-side for short password', async () => {
    vi.mocked(supabase.auth.signUp).mockResolvedValueOnce({ data: {} as never, error: null });
    renderLogin();
    fireEvent.click(screen.getByText('Belum punya akun? Daftar di sini'));
    fireEvent.change(screen.getByPlaceholderText('Alamat Email'), { target: { value: 'admin@teater.com' } });
    fireEvent.change(screen.getByPlaceholderText('Kata Sandi'), { target: { value: 'short' } });
    fireEvent.submit(screen.getByRole('button', { name: /Daftar Akun/i }));
    await waitFor(() => {
      expect(supabase.auth.signUp).toHaveBeenCalled();
    });
  });
});
