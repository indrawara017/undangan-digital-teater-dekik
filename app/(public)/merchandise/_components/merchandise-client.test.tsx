import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { MerchandiseClient, type MerchandiseProduct } from './merchandise-client';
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

const sampleProducts: MerchandiseProduct[] = [
  {
    id: 'm1',
    name: 'Pin Enamel Dekik',
    slug: 'pin-enamel-dekik',
    description: 'Pin kuningan',
    price: 35000,
    stock: 20,
    category: 'Pin & Stiker',
    image_url: 'https://cdn.example.com/pin.jpg',
    image_urls: ['https://cdn.example.com/pin.jpg'],
    variants: [
      { name: 'Warna', options: ['Emas', 'Hitam'] },
      { name: 'Model', options: ['Bulat'] },
    ],
    event_id: null,
    is_featured: true,
    sort_order: 1,
  },
  {
    id: 'm2',
    name: 'Kaos Panen Anak',
    slug: 'kaos-panen-anak',
    description: 'Kaos katun',
    price: 95000,
    stock: 15,
    category: 'Kaos & Pakaian',
    image_url: 'https://cdn.example.com/kaos.jpg',
    image_urls: ['https://cdn.example.com/kaos.jpg'],
    variants: ['S', 'M', 'L'],
    event_id: null,
    is_featured: false,
    sort_order: 2,
  },
];

describe('MerchandiseClient dynamic catalog & best products', () => {
  it('menampilkan seksi Produk Terbaik dan filter kategori dinamis termasuk kategori kustom', () => {
    render(
      <MerchandiseClient
        products={sampleProducts}
        events={[]}
        config={DEFAULT_CONFIG}
      />,
    );

    const bestSection = screen.getByLabelText('Produk Terbaik');
    expect(within(bestSection).getByText('Pin Enamel Dekik')).toBeInTheDocument();
    expect(within(bestSection).getByText('2 Warna · 1 Model')).toBeInTheDocument();

    const customCategoryBtn = screen.getByRole('button', { name: 'Pin & Stiker' });
    expect(customCategoryBtn).toBeInTheDocument();

    fireEvent.click(customCategoryBtn);
    expect(screen.queryByLabelText('Produk Terbaik')).not.toBeInTheDocument();
    expect(screen.getByText('Pin Enamel Dekik')).toBeInTheDocument();
    expect(screen.queryByText('Kaos Panen Anak')).not.toBeInTheDocument();
  });
});
