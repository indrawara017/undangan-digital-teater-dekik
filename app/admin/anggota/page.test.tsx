import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import AnggotaPage from '@/app/admin/anggota/page';

const { upsertSpy, storageUploadSpy } = vi.hoisted(() => ({
  upsertSpy: vi.fn().mockResolvedValue({ error: null }),
  storageUploadSpy: vi.fn().mockResolvedValue({ error: null }),
}));

vi.mock('@/lib/revalidate-client', () => ({
  revalidatePublicContent: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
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
                {
                  id: '22222222-2222-2222-2222-222222222222',
                  name: 'Sinta Wijaya',
                  generation: 15,
                  position: 'Sekretaris',
                  photo_url: '',
                },
              ],
              error: null,
            }),
        }),
      }),
      upsert: upsertSpy,
      delete: () => ({
        eq: vi.fn().mockResolvedValue({ error: null }),
      }),
    }),
    storage: {
      from: () => ({
        download: vi.fn().mockResolvedValue({ data: null }),
        upload: storageUploadSpy,
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cdn.example.com/${path}` },
        }),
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

describe('Admin Keturunan Page (/admin/anggota)', () => {
  it('menampilkan statistik keturunan terbaru, thumbnail 1:1, dan metadata keturunan', async () => {
    render(<AnggotaPage />);

    await waitFor(() =>
      expect(screen.getAllByText('Rendra Pratama').length).toBeGreaterThan(0)
    );

    const stats = screen.getByLabelText('Statistik Anggota');
    expect(stats).toHaveTextContent('Total Anggota');
    expect(stats).toHaveTextContent('K-16');
    expect(stats).toHaveTextContent('Jumlah Keturunan');

    const img = screen.getAllByAltText('Rendra Pratama')[0];
    expect(img.parentElement).toHaveClass('aspect-square');
    expect(screen.getAllByText('Keturunan 16').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Ketua Umum').length).toBeGreaterThan(0);
  });

  it('menggunakan judul rata tengah tanpa tombol X dan menyimpan input manual keturunan serta jabatan', async () => {
    render(<AnggotaPage />);

    await waitFor(() =>
      expect(screen.getAllByText('Rendra Pratama').length).toBeGreaterThan(0)
    );

    fireEvent.click(screen.getByRole('button', { name: /tambah anggota/i }));

    expect(screen.queryByRole('button', { name: /tutup/i })).not.toBeInTheDocument();
    const header = document.body.querySelector('[data-slot="dialog-header"]');
    expect(header).toHaveClass('text-center');

    const photoPreviewContainer = screen
      .getByLabelText('Unggah foto profil anggota 1 banding 1')
      .parentElement;
    expect(photoPreviewContainer).toHaveClass('aspect-square');

    fireEvent.change(screen.getByLabelText('Nama Lengkap'), {
      target: { value: 'Nadia Kusuma' },
    });

    fireEvent.change(screen.getByLabelText('Keturunan ke-'), {
      target: { value: '17' },
    });
    expect(screen.getByLabelText('Keturunan ke-')).toHaveValue(17);

    fireEvent.change(screen.getByLabelText('Jabatan Struktural (Sebagai Apa)'), {
      target: { value: 'Bendahara' },
    });
    expect(screen.getByLabelText('Jabatan Struktural (Sebagai Apa)')).toHaveValue('Bendahara');

    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));

    await waitFor(() => {
      expect(upsertSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Nadia Kusuma',
          generation: 17,
          position: 'Bendahara',
        })
      );
      expect(storageUploadSpy).toHaveBeenCalled();
    });
  });
});
