import { describe, expect, it, vi, afterEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { OrderStatusClient } from './order-status-client';
import { DEFAULT_CONFIG, type GlobalConfig } from '@/lib/config';
import type { OrderItem, TicketItem } from '@/lib/types';

const refreshMock = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: refreshMock }),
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

vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element
  default: ({ alt, src, ...props }: ComponentProps<'img'>) => <img alt={alt} src={src} {...props} />,
}));

afterEach(() => {
  vi.restoreAllMocks();
  refreshMock.mockReset();
  window.localStorage.clear();
});

const pendingQrisOrder: OrderItem = {
  id: 'ord-1',
  order_number: 'ORD-2611-QR01',
  event_id: 'evt-1',
  buyer_name: 'Laras',
  buyer_phone: '08123456789',
  total_amount: 75000,
  payment_method: 'qris',
  payment_status: 'pending',
  expires_at: new Date(Date.now() + 3600000).toISOString(),
  created_at: new Date().toISOString(),
  events: {
    id: 'evt-1',
    title: 'Panen Anak',
  },
};

const sampleTicket: TicketItem = {
  id: 'tik-1',
  order_id: 'ord-free',
  ticket_tier_id: 'tier-1',
  ticket_code: 'TIK-FREE01',
  qr_code_hash: 'hash-free-01',
  attendee_name: 'Laras',
  is_checked_in: false,
  signed_qr_token: 'signed-token-01',
  ticket_tiers: {
    name: 'Gratis Umum',
    price: 0,
  },
};

describe('OrderStatusClient payment display', () => {
  it('menampilkan QRIS, tombol salin rekening, dan tombol konfirmasi WhatsApp untuk pesanan pending', () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });

    const config: GlobalConfig = {
      ...DEFAULT_CONFIG,
      whatsapp: '081234567890',
      qrisImageUrl: 'https://example.com/qris.png',
      qrisLabel: 'QRIS Teater Dekik',
    };

    render(<OrderStatusClient order={pendingQrisOrder} tickets={[]} config={config} />);

    expect(screen.getByText('QRIS')).toBeInTheDocument();
    expect(screen.getByAltText('QRIS Teater Dekik')).toBeInTheDocument();

    const copyBtn = screen.getByRole('button', { name: /Salin nomor Bank BRI/i });
    fireEvent.click(copyBtn);
    expect(writeText).toHaveBeenCalledWith(DEFAULT_CONFIG.bankAccountNumber);

    const waLink = screen.getByRole('link', { name: /Konfirmasi via WhatsApp Admin/i });
    expect(waLink).toHaveAttribute('href', expect.stringContaining('https://wa.me/6281234567890?text='));
  });

  it('menampilkan status Tiket Gratis Terbit dan QR tiket langsung untuk tiket gratis lunas', () => {
    const freePaidOrder: OrderItem = {
      ...pendingQrisOrder,
      id: 'ord-free',
      order_number: 'ORD-2611-FR01',
      total_amount: 0,
      payment_method: 'free_ticket',
      payment_status: 'paid',
      paid_at: new Date().toISOString(),
    };

    render(<OrderStatusClient order={freePaidOrder} tickets={[sampleTicket]} config={DEFAULT_CONFIG} />);

    expect(screen.getByText('Tiket Gratis Terbit')).toBeInTheDocument();
    expect(screen.getByText('Tiket Gratis')).toBeInTheDocument();
    expect(screen.getByText('TIK-FREE01')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Simpan Gambar QR/i })).toBeInTheDocument();
    expect(window.localStorage.getItem('teater_dekik_last_order_number')).toBe('ORD-2611-FR01');
    expect(screen.queryByText('Instruksi Pembayaran')).not.toBeInTheDocument();
  });
});
