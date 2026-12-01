import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { ImageCropperDialog } from './image-cropper-dialog';
import * as imageCropLib from '@/lib/image-crop';

describe('ImageCropperDialog', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('merender preset rasio, slider zoom, dan memanggil cropAndCompressImage saat tombol Upload diklik', async () => {
    const sampleFile = new File(['dummy'], 'foto.jpg', { type: 'image/jpeg' });
    const fakeResult: imageCropLib.CompressedImageResult = {
      blob: new Blob(['ok'], { type: 'image/webp' }),
      file: new File(['ok'], 'foto.webp', { type: 'image/webp' }),
      contentType: 'image/webp',
      extension: 'webp',
      width: 1200,
      height: 1200,
      originalSize: 2_000_000,
      compressedSize: 240_000,
      wasCompressed: true,
    };

    const cropSpy = vi
      .spyOn(imageCropLib, 'cropAndCompressImage')
      .mockResolvedValue(fakeResult);
    const onConfirm = vi.fn();

    render(
      <ImageCropperDialog
        file={sampleFile}
        title="Crop Foto"
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByText('Crop Foto')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '1:1' })).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(screen.getByRole('button', { name: '9:16' }));
    expect(screen.getByRole('button', { name: '9:16' })).toHaveAttribute('aria-pressed', 'true');

    const slider = screen.getByLabelText('Zoom crop gambar');
    fireEvent.change(slider, { target: { value: '1.5' } });
    expect(slider).toHaveValue('1.5');

    fireEvent.click(screen.getByRole('button', { name: 'Upload' }));
    await waitFor(() => {
      expect(cropSpy).toHaveBeenCalledTimes(1);
      expect(onConfirm).toHaveBeenCalledWith(fakeResult);
    });
  });

  it('menyembunyikan pilihan rasio ketika hanya 1 rasio (1:1) yang diberikan dan tidak menampilkan teks deskriptif', () => {
    const sampleFile = new File(['dummy'], 'produk.jpg', { type: 'image/jpeg' });

    render(
      <ImageCropperDialog
        file={sampleFile}
        title="Crop Foto Produk"
        aspectPresets={[{ id: '1:1', label: '1:1', ratio: 1, targetWidth: 1200, targetHeight: 1200 }]}
        initialAspectId="1:1"
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />,
    );

    expect(screen.queryByRole('group', { name: /pilih rasio aspek crop/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/geser untuk mengatur posisi/i)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Upload' })).toBeInTheDocument();
  });
});
