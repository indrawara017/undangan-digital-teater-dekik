import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { DesignMainAssets } from './design-main-assets';
import { supabase } from '@/lib/supabase';

vi.mock('@/lib/revalidate-client', () => ({
  revalidatePublicContent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn(),
    },
  },
}));

describe('DesignMainAssets', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('menampilkan poster 9:16 yang sudah diunggah pada event terpilih dan mereset state saat berganti event', async () => {
    const listMock = vi.fn().mockImplementation(async (eventId: string) => {
      if (eventId === 'ev-empty') {
        return { data: [], error: null };
      }
      return {
        data: [
          {
            name: 'design.jpg',
            updated_at: '2026-11-30T10:00:00.000Z',
          },
        ],
        error: null,
      };
    });

    vi.mocked(supabase.storage.from).mockImplementation(
      (() => ({
        list: listMock,
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cdn.example.com/assets/${path}` },
        }),
        upload: vi.fn().mockResolvedValue({ error: null }),
      })) as never,
    );

    const { rerender } = render(<DesignMainAssets key="ev-empty" selectedEventId="ev-empty" />);

    await waitFor(() => {
      expect(screen.getAllByText('Belum ada gambar')).toHaveLength(3);
    });

    rerender(<DesignMainAssets key="ev-filled" selectedEventId="ev-filled" />);

    await waitFor(() => {
      const posterImg = screen.getByAltText('Poster Pementasan (9:16)');
      expect(posterImg).toBeInTheDocument();
      expect(posterImg.getAttribute('src')).toContain('https://cdn.example.com/assets/ev-filled/design.jpg?t=');
      expect(posterImg.parentElement).toHaveClass('aspect-[9/16]');
    });
  });

  it('menampilkan pratinjau Desain Tiket (16:9) dengan aspect-[16/9] dan tidak menampilkan pemilih rasio untuk Visual Background', async () => {
    vi.mocked(supabase.storage.from).mockImplementation(
      (() => ({
        list: vi.fn().mockResolvedValue({
          data: [{ name: 'ticket.jpg', updated_at: '2026-12-01T10:00:00.000Z' }],
          error: null,
        }),
        getPublicUrl: (path: string) => ({
          data: { publicUrl: `https://cdn.example.com/assets/${path}` },
        }),
        upload: vi.fn().mockResolvedValue({ error: null }),
      })) as never,
    );

    const { container } = render(<DesignMainAssets selectedEventId="ev-ticket" />);

    await waitFor(() => {
      const ticketImg = screen.getByAltText('Desain Tiket (16:9)');
      expect(ticketImg).toBeInTheDocument();
      expect(ticketImg.parentElement).toHaveClass('aspect-[16/9]');
    });

    const bgInput = container.querySelector('#upload-background\\.jpg') as HTMLInputElement;
    const bgFile = new File(['dummy'], 'bg.jpg', { type: 'image/jpeg' });
    fireEvent.change(bgInput, { target: { files: [bgFile] } });

    await waitFor(() => {
      expect(screen.getByText('Sesuaikan Visual Background')).toBeInTheDocument();
    });
    expect(screen.queryByRole('group', { name: /pilih rasio aspek crop/i })).not.toBeInTheDocument();
  });
});
