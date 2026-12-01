import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { QRScannerModal } from './QRScannerModal';

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class MockHtml5Qrcode {
    isScanning = false;
    start = vi.fn().mockResolvedValue(undefined);
    stop = vi.fn().mockResolvedValue(undefined);
    clear = vi.fn();
  },
}));

describe('QRScannerModal full-screen continuous gate scanner (WP8)', () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('menampilkan overlay hijau dengan nama besar dan otomatis hilang agar siap pindai berikutnya', async () => {
    const onCheckIn = vi.fn().mockResolvedValue({
      success: true,
      status: 'SUCCESS',
      guestName: 'Budi Santoso',
      category: 'VIP Presale',
      message: 'Check-in berhasil',
    });

    render(
      <QRScannerModal
        isOpen
        onClose={vi.fn()}
        onCheckIn={onCheckIn}
        autoDismissMs={350}
      />,
    );

    const input = screen.getByPlaceholderText(/Ketik kode TIK/i);
    fireEvent.change(input, { target: { value: 'TIK-001' } });
    fireEvent.submit(input.closest('form')!);

    await waitFor(() => {
      expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
      expect(screen.getByText('Check-In Berhasil')).toBeInTheDocument();
      expect(screen.getByText('1 masuk')).toBeInTheDocument();
    });

    // Otomatis hilang setelah jeda singkat tanpa menutup modal
    await waitFor(
      () => {
        expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument();
      },
      { timeout: 1500 },
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it.each([
    ['ALREADY_CHECKED_IN', true, 'Tiket Sudah Dipakai'],
    ['EVENT_MISMATCH', false, 'Salah Pementasan'],
    ['INVALID_SIGNATURE', false, 'QR Tidak Asli / Rusak'],
    ['NOT_FOUND', false, 'Tiket Tidak Ditemukan'],
  ] as const)(
    'menampilkan pesan bahasa awam dan saran tindakan untuk status %s',
    async (status, alreadyCheckedIn, expectedTitle) => {
      const onCheckIn = vi.fn().mockResolvedValue({
        success: alreadyCheckedIn,
        alreadyCheckedIn,
        status,
        guestName: alreadyCheckedIn ? 'Rina' : undefined,
        message: 'Status detail',
      });

      render(
        <QRScannerModal
          isOpen
          onClose={vi.fn()}
          onCheckIn={onCheckIn}
          autoDismissMs={2500}
        />,
      );

      const input = screen.getByPlaceholderText(/Ketik kode TIK/i);
      fireEvent.change(input, { target: { value: `CODE-${status}` } });
      fireEvent.submit(input.closest('form')!);

      await waitFor(() => {
        expect(screen.getByText(expectedTitle)).toBeInTheDocument();
        expect(screen.getByText(/Saran tindakan:/i)).toBeInTheDocument();
      });
    },
  );
});
