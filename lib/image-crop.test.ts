import { describe, expect, it } from 'vitest';
import {
  compressImageFile,
  computeInteractiveCropRect,
  computePosterCropRect,
  computeScaledDimensions,
  computeSquareCropRect,
  formatBytesToReadable,
} from './image-crop';

describe('image-crop ratio helpers', () => {
  it('mempertahankan ukuran penuh jika sumber sudah berasio 9:16 portrait', () => {
    expect(computePosterCropRect(900, 1600, 'center')).toEqual({
      sx: 0,
      sy: 0,
      sw: 900,
      sh: 1600,
    });
  });

  it('memotong gambar lebih lebar secara horizontal sesuai fokus ke rasio 9:16', () => {
    // Tinggi 1600 -> lebar 9:16 = 900, sisa horizontal = 1300 - 900 = 400
    expect(computePosterCropRect(1300, 1600, 'start')).toEqual({
      sx: 0,
      sy: 0,
      sw: 900,
      sh: 1600,
    });
    expect(computePosterCropRect(1300, 1600, 'center')).toEqual({
      sx: 200,
      sy: 0,
      sw: 900,
      sh: 1600,
    });
    expect(computePosterCropRect(1300, 1600, 'end')).toEqual({
      sx: 400,
      sy: 0,
      sw: 900,
      sh: 1600,
    });
  });

  it('memotong gambar lebih tinggi secara vertikal sesuai fokus ke rasio 9:16', () => {
    // Lebar 900 -> tinggi 9:16 = 1600, sisa vertikal = 2000 - 1600 = 400
    expect(computePosterCropRect(900, 2000, 'start')).toEqual({
      sx: 0,
      sy: 0,
      sw: 900,
      sh: 1600,
    });
    expect(computePosterCropRect(900, 2000, 'center')).toEqual({
      sx: 0,
      sy: 200,
      sw: 900,
      sh: 1600,
    });
    expect(computePosterCropRect(900, 2000, 'end')).toEqual({
      sx: 0,
      sy: 400,
      sw: 900,
      sh: 1600,
    });
  });

  it('menjaga perhitungan crop square 1:1 tetap kompatibel', () => {
    expect(computeSquareCropRect(800, 1000, 'start')).toEqual({
      sx: 0,
      sy: 0,
      size: 800,
    });
    expect(computeSquareCropRect(800, 1000, 'end')).toEqual({
      sx: 0,
      sy: 200,
      size: 800,
    });
  });

  it('menghitung downscale proporsional tanpa memperbesar gambar kecil dan memformat ukuran byte', () => {
    expect(computeScaledDimensions(4000, 3000, 1920)).toEqual({
      width: 1920,
      height: 1440,
      wasResized: true,
    });
    expect(computeScaledDimensions(800, 600, 1920)).toEqual({
      width: 800,
      height: 600,
      wasResized: false,
    });

    expect(formatBytesToReadable(512)).toBe('512 B');
    expect(formatBytesToReadable(350 * 1024)).toBe('350 KB');
    expect(formatBytesToReadable(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });

  it('menghitung area crop interaktif berdasarkan zoom dan geser posisi pan', () => {
    const centered = computeInteractiveCropRect({
      naturalWidth: 1600,
      naturalHeight: 1600,
      frameWidth: 200,
      frameHeight: 200,
      zoom: 2,
      offsetX: 0,
      offsetY: 0,
    });
    expect(centered).toEqual({ sx: 400, sy: 400, sw: 800, sh: 800 });
  });

  it('melewati kompresi untuk file SVG dan GIF secara utuh', async () => {
    const svgFile = new File(['<svg></svg>'], 'logo.svg', { type: 'image/svg+xml' });
    const result = await compressImageFile(svgFile);
    expect(result.wasCompressed).toBe(false);
    expect(result.file).toBe(svgFile);
    expect(result.extension).toBe('svg');
  });
});
