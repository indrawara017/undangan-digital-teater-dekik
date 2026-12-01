import { describe, expect, it, vi, beforeAll, afterAll } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { MerchandiseModal, type MerchandiseItem } from './merchandise-modal';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn(),
    },
  },
}));

const originalResizeObserver = globalThis.ResizeObserver;
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeAll(() => {
  globalThis.ResizeObserver = class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver;
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

function ModalHarness({
  initialForm,
  availableCategories = [],
}: {
  initialForm: MerchandiseItem;
  availableCategories?: string[];
}) {
  const [form, setForm] = React.useState<MerchandiseItem>(initialForm);
  return (
    <MerchandiseModal
      isOpen
      onClose={vi.fn()}
      form={form}
      setForm={setForm}
      isEditing={false}
      onSave={(e) => e.preventDefault()}
      saving={false}
      events={[]}
      availableCategories={availableCategories}
    />
  );
}

describe('MerchandiseModal dynamic inputs', () => {
  it('mengizinkan tambah kategori kustom dan multi-grup varian (Warna + Ukuran)', () => {
    render(
      <ModalHarness
        availableCategories={['Pin Enamel']}
        initialForm={{
          name: '',
          description: '',
          price: 0,
          stock: 0,
          category: 'Umum',
          image_url: '',
          image_urls: ['https://cdn.example.com/a.jpg', 'https://cdn.example.com/b.jpg'],
          variants: [],
          event_id: null,
          is_active: true,
          is_featured: false,
          sort_order: 0,
        }}
      />,
    );

    // Tambah kategori baru secara dinamis
    fireEvent.click(screen.getByRole('button', { name: /\+ Kategori Baru/i }));
    fireEvent.change(screen.getByLabelText('Nama kategori baru'), {
      target: { value: 'Zine Koleksi' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Pakai' }));

    // Tambah grup Warna & opsi warna
    fireEvent.click(screen.getByRole('button', { name: /^Warna$/i }));
    fireEvent.change(screen.getByLabelText('Tambah opsi untuk Warna'), {
      target: { value: 'Hitam' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Tambah' })[0]);
    expect(screen.getByText('Hitam')).toBeInTheDocument();

    // Tautkan foto varian dari galeri maupun link URL
    fireEvent.click(screen.getByRole('button', { name: 'Atur foto varian Hitam' }));
    fireEvent.click(screen.getByRole('button', { name: 'Pilih foto galeri 2 untuk Hitam' }));
    fireEvent.change(screen.getByLabelText('Link foto untuk Hitam'), {
      target: { value: 'https://cdn.example.com/hitam-custom.jpg' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Terapkan' }));
    expect(screen.getByLabelText('Link foto untuk Hitam')).toHaveValue(
      'https://cdn.example.com/hitam-custom.jpg',
    );

    // Tambah grup Ukuran & klik saran cepat
    fireEvent.click(screen.getByRole('button', { name: /^Ukuran$/i }));
    expect(screen.getByLabelText('Tambah opsi untuk Ukuran')).toBeInTheDocument();

    // Jadikan foto ke-2 sebagai sampul utama
    fireEvent.click(screen.getByRole('button', { name: 'Jadikan foto 2 sampul' }));
    expect(screen.getByAltText('Foto 1')).toHaveAttribute(
      'src',
      'https://cdn.example.com/b.jpg',
    );
  }, 15000);

  it('merender tata letak 3 kolom minimalis tanpa teks deskriptif', () => {
    render(
      <MerchandiseModal
        isOpen
        onClose={vi.fn()}
        onSave={vi.fn()}
        isEditing={false}
        form={{
          name: '',
          category: 'Umum',
          description: '',
          price: 0,
          stock: 0,
          is_active: true,
          is_featured: false,
          sort_order: 0,
          image_url: '',
          image_urls: [],
          event_id: null,
          variants: [],
        }}
        setForm={vi.fn()}
        events={[]}
        availableCategories={['Umum']}
        saving={false}
      />,
    );

    const body = document.querySelector('[data-slot="dialog-body"]');
    expect(body).toHaveClass('lg:grid-cols-[210px_minmax(0,1fr)_320px]');
    expect(screen.queryByText(/Foto pertama menjadi sampul/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Tanpa varian \(produk tunggal\)/i)).not.toBeInTheDocument();
  });
});
