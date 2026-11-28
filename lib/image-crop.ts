export type SquareCropFocus = 'center' | 'start' | 'end';

export interface SquareCropRect {
  sx: number;
  sy: number;
  size: number;
}

export interface CropSquareResult {
  blob: Blob;
  contentType: 'image/webp' | 'image/jpeg';
  extension: 'webp' | 'jpg';
  width: number;
  height: number;
}

/**
 * Computes a 1:1 source crop rectangle from image dimensions and focal bias.
 * For portrait photos, 'start' preserves the top (headroom) and 'center' centers vertically.
 */
export function computeSquareCropRect(
  naturalWidth: number,
  naturalHeight: number,
  focus: SquareCropFocus = 'center',
): SquareCropRect {
  const width = Math.max(1, Math.round(naturalWidth));
  const height = Math.max(1, Math.round(naturalHeight));
  const size = Math.min(width, height);

  if (width === height) {
    return { sx: 0, sy: 0, size };
  }

  const extraX = width - size;
  const extraY = height - size;

  const factor = focus === 'start' ? 0 : focus === 'end' ? 1 : 0.5;

  return {
    sx: Math.round(extraX * factor),
    sy: Math.round(extraY * factor),
    size,
  };
}

function loadImageFromFile(file: File): Promise<{
  image: HTMLImageElement;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        image: img,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Gagal membaca gambar untuk crop 1:1'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Crops any uploaded image to an 800x800 1:1 square WebP (with JPEG fallback).
 */
export async function cropImageToSquare(
  file: File,
  options?: {
    size?: number;
    focus?: SquareCropFocus;
    quality?: number;
  },
): Promise<CropSquareResult> {
  const targetSize = Math.max(64, Math.min(1600, options?.size ?? 800));
  const focus = options?.focus ?? 'center';
  const quality = options?.quality ?? 0.88;

  const { image, cleanup } = await loadImageFromFile(file);

  try {
    const naturalWidth = image.naturalWidth || image.width;
    const naturalHeight = image.naturalHeight || image.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error('Dimensi gambar tidak valid');
    }

    const crop = computeSquareCropRect(naturalWidth, naturalHeight, focus);
    const canvas = document.createElement('canvas');
    canvas.width = targetSize;
    canvas.height = targetSize;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(
      image,
      crop.sx,
      crop.sy,
      crop.size,
      crop.size,
      0,
      0,
      targetSize,
      targetSize,
    );

    const webpBlob = await canvasToBlob(canvas, 'image/webp', quality);
    if (webpBlob && webpBlob.type === 'image/webp') {
      return {
        blob: webpBlob,
        contentType: 'image/webp',
        extension: 'webp',
        width: targetSize,
        height: targetSize,
      };
    }

    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', quality);
    if (jpegBlob) {
      return {
        blob: jpegBlob,
        contentType: 'image/jpeg',
        extension: 'jpg',
        width: targetSize,
        height: targetSize,
      };
    }

    throw new Error('Gagal mengonversi gambar hasil crop 1:1');
  } finally {
    cleanup();
  }
}
