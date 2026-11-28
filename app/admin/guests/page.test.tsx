import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import GuestsPage from './page';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () =>
          Promise.resolve({
            data: [
              {
                id: 'g-1',
                name: 'Raka Pratama',
                slug: 'raka-pratama',
                category: 'Alumni',
                gender: 'Laki-laki',
                whatsapp: '081234567890',
                created_at: '2026-11-28T00:00:00Z',
              },
              {
                id: 'g-2',
                name: 'Nadia Laras',
                slug: 'nadia-laras',
                category: 'Teater',
                gender: null,
                whatsapp: '081298765432',
                created_at: '2026-11-27T00:00:00Z',
              },
            ],
          }),
      }),
    }),
  },
}));

const originalResizeObserver = globalThis.ResizeObserver;

beforeAll(() => {
  globalThis.ResizeObserver = class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('/admin/guests layout hierarchy', () => {
  it('menampilkan statistik minimalis di atas, lalu pencarian/filter/tambah, kemudian tabel tamu', async () => {
    render(<GuestsPage />);

    await waitFor(() => {
      expect(screen.getAllByText('Raka Pratama').length).toBeGreaterThan(0);
    });

    const statsSection = screen.getByLabelText('Statistik Tamu');
    const searchInput = screen.getByLabelText('Cari nama tamu');
    const filterTrigger = screen.getByLabelText('Filter kategori tamu');
    const addButton = screen.getByRole('button', { name: /tambah tamu/i });
    const table = screen.getByRole('table');

    expect(statsSection).toHaveTextContent('Total Tamu');
    expect(statsSection).toHaveTextContent('2');
    expect(statsSection).toHaveTextContent('Alumni');
    expect(statsSection).toHaveTextContent('Teater');

    // Urutan DOM: Statistik -> Pencarian/Filter/Tambah -> Tabel
    expect(
      statsSection.compareDocumentPosition(searchInput) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      searchInput.compareDocumentPosition(filterTrigger) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      filterTrigger.compareDocumentPosition(addButton) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      addButton.compareDocumentPosition(table) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
  });
});
