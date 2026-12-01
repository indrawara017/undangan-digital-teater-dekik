import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { CheckoutClient } from './checkout-client';
import { DEFAULT_CONFIG, type GlobalConfig } from '@/lib/config';
import type { EventItem, TicketTierItem } from '@/lib/types';

const pushMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: { href: string; children?: ReactNode } & ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

afterEach(() => {
  vi.restoreAllMocks();
  pushMock.mockReset();
  window.sessionStorage.clear();
  window.localStorage.clear();
});

const baseEvent: EventItem = {
  id: '11111111-1111-1111-1111-111111111111',
  title: 'Panen Anak',
  slug: 'panen-anak',
};

const paidTier: TicketTierItem = {
  id: '22222222-2222-2222-2222-222222222222',
  event_id: baseEvent.id,
  name: 'Reguler',
  price: 50000,
  quota: 100,
  available_quota: 50,
  max_per_order: 5,
  is_active: true,
  sort_order: 1,
};

const freeTier: TicketTierItem = {
  ...paidTier,
  id: '33333333-3333-3333-3333-333333333333',
  name: 'Gratis Umum',
  price: 0,
};

describe('CheckoutClient payment flow', () => {
  it('menampilkan pilihan metode pembayaran QRIS/Bank/E-Wallet dan mengirim metode terpilih', async () => {
    const config: GlobalConfig = {
      ...DEFAULT_CONFIG,
      qrisImageUrl: 'https://example.com/qris.png',
      qrisLabel: 'QRIS Dekik',
      paymentAccounts: [
        {
          id: 'ew-1',
          type: 'ewallet',
          label: 'DANA',
          accountNumber: '08123456789',
          accountHolder: 'Teater Dekik',
        },
      ],
      orderExpiryHours: 4,
    };

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ success: true, orderNumber: 'ORD-2611-TEST01' }), {
        status: 201,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    render(<CheckoutClient event={baseEvent} tiers={[paidTier]} config={config} />);

    fireEvent.click(screen.getByRole('button', { name: /Tambah tiket Reguler/i }));

    expect(screen.getByText('Metode Pembayaran')).toBeInTheDocument();
    expect(screen.getByText('QRIS')).toBeInTheDocument();
    expect(screen.getByText('Transfer Bank')).toBeInTheDocument();
    expect(screen.getByText('E-Wallet')).toBeInTheDocument();
    expect(screen.getByText(/kedaluwarsa dalam 4 jam/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^E-Wallet/i }));

    fireEvent.change(screen.getByPlaceholderText('Nama pemegang tiket #1'), {
      target: { value: 'Andi Wijaya' },
    });
    fireEvent.change(screen.getByPlaceholderText('Masukkan nama lengkap'), {
      target: { value: 'Andi Wijaya' },
    });
    fireEvent.change(screen.getByPlaceholderText('Contoh: 6281234567890'), {
      target: { value: '081234567890' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Konfirmasi Pesanan/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });

    const [, init] = fetchMock.mock.calls[0];
    const parsedBody = JSON.parse(String(init?.body));
    expect(parsedBody.paymentMethod).toBe('ewallet');
    expect(pushMock).toHaveBeenCalledWith('/orders/ORD-2611-TEST01');
  });

  it('menyalin nama pemesan ke peserta tiket pertama saat centang Sama dengan data pemesan aktif', () => {
    render(<CheckoutClient event={baseEvent} tiers={[paidTier]} config={DEFAULT_CONFIG} />);

    fireEvent.click(screen.getByRole('button', { name: /Tambah tiket Reguler/i }));
    fireEvent.change(screen.getByPlaceholderText('Masukkan nama lengkap'), {
      target: { value: 'Dewi Kirana' },
    });

    const checkbox = screen.getByRole('checkbox', { name: /Sama dengan data pemesan/i });
    fireEvent.click(checkbox);

    expect(screen.getByPlaceholderText('Nama pemegang tiket #1')).toHaveValue('Dewi Kirana');
  });

  it('menyembunyikan pemilih metode bayar dan menampilkan info tiket gratis saat total 0', () => {
    render(<CheckoutClient event={baseEvent} tiers={[freeTier]} config={DEFAULT_CONFIG} />);

    fireEvent.click(screen.getByRole('button', { name: /Tambah tiket Gratis Umum/i }));

    expect(screen.queryByText('Metode Pembayaran')).not.toBeInTheDocument();
    expect(screen.getByText(/Tiket Gratis — E-Tiket QR langsung terbit/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Terbitkan Tiket Gratis/i })).toBeInTheDocument();
  });
});
