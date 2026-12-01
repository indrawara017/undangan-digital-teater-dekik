import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { DesignCastAssigner } from './design-cast-assigner';

const { eventCastUpsertSpy, storageUploadSpy } = vi.hoisted(() => ({
  eventCastUpsertSpy: vi.fn().mockResolvedValue({ error: null }),
  storageUploadSpy: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock('@/lib/revalidate-client', () => ({
  revalidatePublicContent: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      if (table === 'members') {
        return {
          select: () => ({
            order: () => ({
              order: () =>
                Promise.resolve({
                  data: [
                    {
                      id: '11111111-1111-1111-1111-111111111111',
                      name: 'Rendra Pratama',
                      generation: 16,
                      position: 'Ketua Umum',
                      photo_url: 'https://cdn.example.com/rendra.webp',
                    },
                  ],
                  error: null,
                }),
            }),
          }),
        };
      }
      if (table === 'event_cast') {
        return {
          select: () => ({
            eq: () => ({
              order: () => Promise.resolve({ data: [], error: null }),
            }),
          }),
          upsert: eventCastUpsertSpy,
          delete: () => ({
            eq: () => ({
              eq: vi.fn().mockResolvedValue({ error: null }),
            }),
          }),
        };
      }
      return {};
    },
    storage: {
      from: () => ({
        download: vi.fn().mockResolvedValue({ data: null }),
        upload: storageUploadSpy,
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

describe('DesignCastAssigner (reusing Keturunan for production jobs)', () => {
  it('menampilkan struktur formal Keturunan saat memilih anggota, namun menyimpan job pementasan secara terpisah', async () => {
    render(<DesignCastAssigner eventId="22222222-2222-2222-2222-222222222222" />);

    await waitFor(() =>
      expect(screen.getByText(/belum ada pemeran ditugaskan/i)).toBeInTheDocument()
    );

    fireEvent.click(screen.getAllByRole('button', { name: /tambah pemeran/i })[0]);

    await waitFor(() =>
      expect(screen.getByText('Rendra Pratama')).toBeInTheDocument()
    );
    expect(screen.getByText('K-16')).toBeInTheDocument();
    expect(screen.getByText('Ketua Umum')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /rendra pratama/i }));

    expect(screen.getByText(/Struktur Keturunan: Ketua Umum/)).toBeInTheDocument();
    const jobInput = screen.getByLabelText(/Job di Pementasan Ini/i);
    fireEvent.change(jobInput, { target: { value: 'Pemeran Utama' } });

    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(() => {
      expect(eventCastUpsertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          event_id: '22222222-2222-2222-2222-222222222222',
          member_id: '11111111-1111-1111-1111-111111111111',
          role: 'Pemeran Utama',
        }),
        expect.any(Object)
      );
    });

    await waitFor(() => {
      expect(screen.getAllByText('Pemeran Utama').length).toBeGreaterThan(0);
      expect(screen.getAllByText(/K-16 · Ketua Umum/).length).toBeGreaterThan(0);
    });
  });
});
