import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { MerchandiseDetailClient } from './merchandise-detail-client';
import { DEFAULT_CONFIG } from '@/lib/config';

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

describe('MerchandiseDetailClient multi-group variants', () => {
  it('mengizinkan memilih beberapa grup varian (Warna & Ukuran) dan menyertakannya ke tautan WhatsApp', () => {
    render(
      <MerchandiseDetailClient
        config={{ ...DEFAULT_CONFIG, whatsapp: '081234567890' }}
        product={{
          id: 'm1',
          name: 'Totebag Aksara',
          slug: 'totebag-aksara',
          description: 'Kanvas tebal',
          price: 65000,
          stock: 10,
          category: 'Totebag & Tas',
          image_url: 'https://cdn.example.com/bag.jpg',
          image_urls: ['https://cdn.example.com/bag.jpg'],
          variants: [
            { name: 'Warna', options: ['Hitam', 'Krem'] },
            { name: 'Ukuran', options: ['M', 'L'] },
          ],
          event_id: null,
          is_featured: true,
        }}
      />,
    );

    expect(screen.getByText('Produk Terbaik')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Krem' }));
    fireEvent.click(screen.getByRole('button', { name: 'L' }));

    const waLink = screen.getByRole('link', { name: /Pesan via WhatsApp/i });
    const decoded = decodeURIComponent(waLink.getAttribute('href') || '');
    expect(decoded).toContain('Warna: *Krem*');
    expect(decoded).toContain('Ukuran: *L*');
  });

  it('otomatis mengganti foto utama produk sesuai foto varian yang dipilih', () => {
    render(
      <MerchandiseDetailClient
        config={DEFAULT_CONFIG}
        product={{
          id: 'm2',
          name: 'Kaos Teater',
          slug: 'kaos-teater',
          description: 'Katun 24s',
          price: 90000,
          stock: 15,
          category: 'Kaos & Pakaian',
          image_url: 'https://cdn.example.com/hitam.jpg',
          image_urls: ['https://cdn.example.com/hitam.jpg'],
          variants: [
            {
              name: 'Warna',
              options: ['Hitam', 'Putih'],
              optionImages: {
                Hitam: 'https://cdn.example.com/hitam.jpg',
                Putih: 'https://cdn.example.com/putih.jpg',
              },
            },
          ],
          event_id: null,
          is_featured: false,
        }}
      />,
    );

    expect(screen.getByAltText('Kaos Teater')).toHaveAttribute(
      'src',
      'https://cdn.example.com/hitam.jpg',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Putih' }));
    expect(screen.getByAltText('Kaos Teater')).toHaveAttribute(
      'src',
      'https://cdn.example.com/putih.jpg',
    );
  });

  it('menampilkan tombol Selengkapnya untuk deskripsi panjang dan dapat dibuka-tutup', () => {
    const longDescription =
      'Kemeja atau crewneck edisi khusus pementasan Teater Dekik dengan bahan katun premium yang nyaman dipakai sepanjang hari, jahitan rapi, dan sablon tahan lama untuk pemakaian harian maupun acara panggung.';

    render(
      <MerchandiseDetailClient
        config={DEFAULT_CONFIG}
        product={{
          id: 'm3',
          name: 'Coffee Paper',
          slug: 'coffee-paper',
          description: longDescription,
          price: 220000,
          stock: 8,
          category: 'Kaos & Pakaian',
          image_url: 'https://cdn.example.com/coffee.jpg',
          image_urls: ['https://cdn.example.com/coffee.jpg'],
          variants: [],
          event_id: null,
          is_featured: false,
        }}
      />,
    );

    const toggle = screen.getByRole('button', { name: 'Selengkapnya' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(screen.getByText(longDescription)).toHaveClass('line-clamp-3');

    fireEvent.click(toggle);
    const collapseBtn = screen.getByRole('button', { name: 'Lebih sedikit' });
    expect(collapseBtn).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText(longDescription)).not.toHaveClass('line-clamp-3');
  });
});
