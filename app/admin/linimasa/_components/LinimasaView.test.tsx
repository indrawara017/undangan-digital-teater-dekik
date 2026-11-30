import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { LinimasaView } from './LinimasaView';

const { uploadSpy } = vi.hoisted(() => ({
  uploadSpy: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock('@/lib/revalidate-client', () => ({
  revalidatePublicContent: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      if (table === 'events') {
        return {
          select: () => ({
            order: () =>
              Promise.resolve({
                data: [
                  {
                    id: 'ev-past-1',
                    title: 'Monolog Pesisir',
                    slug: 'monolog-pesisir',
                    creator: 'Teater Dekik',
                    status: 'completed',
                    date: '2024-08-17',
                    end_date: null,
                    description: 'Pementasan selesai tahun 2024.',
                  },
                  {
                    id: 'ev-future-1',
                    title: 'Pentas Mendatang 2029',
                    slug: 'pentas-mendatang-2029',
                    creator: 'Teater Dekik',
                    status: 'upcoming',
                    date: '2029-05-01T19:30:00',
                    end_date: null,
                    description: 'Akan dimulai pada 1 Mei 2029.',
                  },
                ],
                error: null,
              }),
          }),
        };
      }
      return {};
    },
    storage: {
      from: () => ({
        download: vi.fn().mockResolvedValue({
          data: {
            text: async () =>
              JSON.stringify([
                {
                  id: 'milestone-1',
                  year: '18 Juli 2010',
                  title: 'Awal Mula & Titik Temu',
                  desc: 'Pendirian Teater Dekik.',
                  tag: 'Kelahiran Komunitas',
                },
                {
                  id: 'ev-future-1',
                  eventId: 'ev-future-1',
                  year: '2029',
                  title: 'Pentas Mendatang 2029',
                  desc: 'Versi lama.',
                  tag: 'Karya: Teater Dekik',
                },
              ]),
          },
        }),
        upload: uploadSpy,
      }),
    },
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

describe('LinimasaView (unified performances & community history)', () => {
  it('menampilkan momen manual serta seluruh pementasan (akan dimulai & selesai) dan mendukung sinkronisasi ke storage', async () => {
    render(<LinimasaView />);

    await waitFor(() =>
      expect(screen.getAllByText('Awal Mula & Titik Temu').length).toBeGreaterThan(0)
    );

    expect(screen.getAllByText('Monolog Pesisir').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Pentas Mendatang 2029').length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Akan Dimulai · 19:30 WIB/i).length).toBeGreaterThan(0);

    fireEvent.click(screen.getByRole('button', { name: /sinkron pementasan/i }));

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(
        'global/history.json',
        expect.any(Blob),
        expect.objectContaining({ upsert: true })
      );
    });

    fireEvent.click(screen.getByRole('button', { name: /tambah momen/i }));
    expect(document.body.querySelector('[data-slot="dialog-header"]')).toHaveClass('text-center');
    expect(document.body.querySelectorAll('[data-slot="dialog-close"]')).toHaveLength(0);
  });
});
