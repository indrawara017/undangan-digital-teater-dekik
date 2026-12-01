export type CropFocus = 'center' | 'start' | 'end';
export type SquareCropFocus = CropFocus;
export type PreferredImageFormat = 'webp' | 'jpeg' | 'png';

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface SquareCropRect {
  sx: number;
  sy: number;
  size: number;
}

export interface CropImageResult {
  blob: Blob;
  contentType: 'image/webp' | 'image/jpeg';
  extension: 'webp' | 'jpg';
  width: number;
  height: number;
}

export interface CompressedImageResult {
  blob: Blob;
  file: File;
  contentType: string;
  extension: string;
  width: number;
  height: number;
  originalSize: number;
  compressedSize: number;
  wasCompressed: boolean;
}

/**
 * Memformat ukuran byte menjadi string ringkas yang mudah dibaca (B / KB / MB).
 */
export function formatBytesToReadable(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/**
 * Menghitung dimensi hasil agar tidak melebihi maxDimension tanpa memperbesar gambar kecil.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number; wasResized: boolean } {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const safeMax = Math.max(64, Math.round(maxDimension));

  if (safeW <= safeMax && safeH <= safeMax) {
    return { width: safeW, height: safeH, wasResized: false };
  }

  const scale = safeMax / Math.max(safeW, safeH);
  return {
    width: Math.max(1, Math.round(safeW * scale)),
    height: Math.max(1, Math.round(safeH * scale)),
    wasResized: true,
  };
}

/**
 * Menghitung area pemotongan (crop rect) untuk rasio aspek target tertentu.
 * Fokus 'start' mempertahankan bagian atas/kiri, 'center' memusatkan, dan 'end' mempertahankan bagian bawah/kanan.
 */
export function computeAspectCropRect(
  naturalWidth: number,
  naturalHeight: number,
  targetAspectRatio: number,
  focus: CropFocus = 'center',
): CropRect {
  const width = Math.max(1, Math.round(naturalWidth));
  const height = Math.max(1, Math.round(naturalHeight));
  const srcRatio = width / height;
  const factor = focus === 'start' ? 0 : focus === 'end' ? 1 : 0.5;

  if (Math.abs(srcRatio - targetAspectRatio) < 0.002) {
    return { sx: 0, sy: 0, sw: width, sh: height };
  }

  if (srcRatio > targetAspectRatio) {
    const sw = Math.max(1, Math.round(height * targetAspectRatio));
    const sx = Math.round((width - sw) * factor);
    return { sx, sy: 0, sw, sh: height };
  }

  const sh = Math.max(1, Math.round(width / targetAspectRatio));
  const sy = Math.round((height - sh) * factor);
  return { sx: 0, sy, sw: width, sh };
}

/**
 * Menghitung rectangle crop dari posisi pan & zoom pada viewport cropper interaktif.
 */
export function computeInteractiveCropRect({
  naturalWidth,
  naturalHeight,
  frameWidth,
  frameHeight,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
}: {
  naturalWidth: number;
  naturalHeight: number;
  frameWidth: number;
  frameHeight: number;
  zoom?: number;
  offsetX?: number;
  offsetY?: number;
}): CropRect {
  const nw = Math.max(1, naturalWidth);
  const nh = Math.max(1, naturalHeight);
  const fw = Math.max(1, frameWidth);
  const fh = Math.max(1, frameHeight);
  const safeZoom = Math.max(1, zoom);

  const baseScale = Math.max(fw / nw, fh / nh);
  const totalScale = baseScale * safeZoom;
  const dispW = nw * totalScale;
  const dispH = nh * totalScale;

  const maxPanX = Math.max(0, (dispW - fw) / 2);
  const maxPanY = Math.max(0, (dispH - fh) / 2);
  const clampedX = Math.max(-maxPanX, Math.min(maxPanX, offsetX));
  const clampedY = Math.max(-maxPanY, Math.min(maxPanY, offsetY));

  const imgLeft = (fw - dispW) / 2 + clampedX;
  const imgTop = (fh - dispH) / 2 + clampedY;

  const sx = Math.max(0, -imgLeft / totalScale);
  const sy = Math.max(0, -imgTop / totalScale);
  const sw = Math.min(nw - sx, fw / totalScale);
  const sh = Math.min(nh - sy, fh / totalScale);

  return {
    sx: Math.round(sx),
    sy: Math.round(sy),
    sw: Math.max(1, Math.round(sw)),
    sh: Math.max(1, Math.round(sh)),
  };
}

/**
 * Computes a 1:1 source crop rectangle from image dimensions and focal bias.
 */
export function computeSquareCropRect(
  naturalWidth: number,
  naturalHeight: number,
  focus: CropFocus = 'center',
): SquareCropRect {
  const rect = computeAspectCropRect(naturalWidth, naturalHeight, 1, focus);
  return { sx: rect.sx, sy: rect.sy, size: Math.min(rect.sw, rect.sh) };
}

/**
 * Menghitung area pemotongan 9:16 portrait (aspect ratio 0.5625) dari dimensi asli gambar.
 */
export function computePosterCropRect(
  naturalWidth: number,
  naturalHeight: number,
  focus: CropFocus = 'center',
): CropRect {
  return computeAspectCropRect(naturalWidth, naturalHeight, 9 / 16, focus);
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
      reject(new Error('Gagal membaca file gambar'));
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

function getFileExtension(fileName: string, fallbackMime: string): string {
  const rawExt = fileName.split('.').pop()?.toLowerCase();
  if (rawExt && rawExt.length <= 5) return rawExt;
  if (fallbackMime.includes('webp')) return 'webp';
  if (fallbackMime.includes('png')) return 'png';
  if (fallbackMime.includes('svg')) return 'svg';
  return 'jpg';
}

function replaceFileExtension(fileName: string, newExt: string): string {
  const base = fileName.replace(/\.[^.]+$/, '') || 'image';
  return `${base}.${newExt}`;
}

async function encodeCanvasBestQuality(
  canvas: HTMLCanvasElement,
  {
    preferredFormat = 'webp',
    quality = 0.9,
    maxBytes,
  }: {
    preferredFormat?: PreferredImageFormat;
    quality?: number;
    maxBytes?: number;
  },
): Promise<{ blob: Blob; contentType: string; extension: string }> {
  if (preferredFormat === 'png') {
    const pngBlob = await canvasToBlob(canvas, 'image/png', 1);
    if (pngBlob) {
      return { blob: pngBlob, contentType: 'image/png', extension: 'png' };
    }
  }

  const qualities = maxBytes
    ? [quality, Math.max(0.84, quality - 0.05), Math.max(0.8, quality - 0.1)]
    : [quality];

  if (preferredFormat === 'webp') {
    for (const q of qualities) {
      const webpBlob = await canvasToBlob(canvas, 'image/webp', q);
      if (webpBlob && webpBlob.type === 'image/webp') {
        if (!maxBytes || webpBlob.size <= maxBytes || q === qualities[qualities.length - 1]) {
          return { blob: webpBlob, contentType: 'image/webp', extension: 'webp' };
        }
      }
    }
  }

  for (const q of qualities) {
    const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', q);
    if (jpegBlob) {
      if (!maxBytes || jpegBlob.size <= maxBytes || q === qualities[qualities.length - 1]) {
        return { blob: jpegBlob, contentType: 'image/jpeg', extension: 'jpg' };
      }
    }
  }

  throw new Error('Gagal mengonversi gambar dari canvas');
}

/**
 * Mengompres file gambar di browser dengan tetap menjaga ketajaman visual.
 * Otomatis melewati SVG/GIF dan mempertahankan file asli jika hasil kompresi lebih besar.
 */
export async function compressImageFile(
  file: File,
  options?: {
    maxDimension?: number;
    quality?: number;
    preferredFormat?: PreferredImageFormat;
    maxBytes?: number;
  },
): Promise<CompressedImageResult> {
  const mime = file.type.toLowerCase();
  if (mime === 'image/svg+xml' || mime === 'image/gif') {
    return {
      blob: file,
      file,
      contentType: file.type,
      extension: getFileExtension(file.name, file.type),
      width: 0,
      height: 0,
      originalSize: file.size,
      compressedSize: file.size,
      wasCompressed: false,
    };
  }

  const maxDimension = options?.maxDimension ?? 1920;
  const quality = options?.quality ?? 0.9;
  const preferredFormat: PreferredImageFormat =
    options?.preferredFormat ?? (mime === 'image/png' ? 'webp' : 'webp');

  const { image, cleanup } = await loadImageFromFile(file);
  try {
    const naturalWidth = image.naturalWidth || image.width;
    const naturalHeight = image.naturalHeight || image.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error('Dimensi gambar tidak valid');
    }

    const scaled = computeScaledDimensions(naturalWidth, naturalHeight, maxDimension);
    const canvas = document.createElement('canvas');
    canvas.width = scaled.width;
    canvas.height = scaled.height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, scaled.width, scaled.height);

    const encoded = await encodeCanvasBestQuality(canvas, {
      preferredFormat,
      quality,
      maxBytes: options?.maxBytes,
    });

    // Guard never-bloat: jika tidak di-resize dan hasil tidak lebih kecil, pakai file asli
    if (!scaled.wasResized && encoded.blob.size >= file.size && preferredFormat !== 'jpeg') {
      return {
        blob: file,
        file,
        contentType: file.type || encoded.contentType,
        extension: getFileExtension(file.name, file.type || encoded.contentType),
        width: naturalWidth,
        height: naturalHeight,
        originalSize: file.size,
        compressedSize: file.size,
        wasCompressed: false,
      };
    }

    const compressedFile = new File(
      [encoded.blob],
      replaceFileExtension(file.name, encoded.extension),
      { type: encoded.contentType },
    );

    return {
      blob: encoded.blob,
      file: compressedFile,
      contentType: encoded.contentType,
      extension: encoded.extension,
      width: scaled.width,
      height: scaled.height,
      originalSize: file.size,
      compressedSize: encoded.blob.size,
      wasCompressed: true,
    };
  } finally {
    cleanup();
  }
}

/**
 * Memotong area tertentu dari gambar lalu mengompresnya pada resolusi target berkualitas tinggi.
 */
export async function cropAndCompressImage(
  file: File,
  crop: CropRect,
  options?: {
    targetWidth?: number;
    targetHeight?: number;
    maxDimension?: number;
    quality?: number;
    preferredFormat?: PreferredImageFormat;
    maxBytes?: number;
  },
): Promise<CompressedImageResult> {
  const { image, cleanup } = await loadImageFromFile(file);
  try {
    const naturalWidth = image.naturalWidth || image.width;
    const naturalHeight = image.naturalHeight || image.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error('Dimensi gambar tidak valid');
    }

    const safeSx = Math.max(0, Math.min(naturalWidth - 1, Math.round(crop.sx)));
    const safeSy = Math.max(0, Math.min(naturalHeight - 1, Math.round(crop.sy)));
    const safeSw = Math.max(1, Math.min(naturalWidth - safeSx, Math.round(crop.sw)));
    const safeSh = Math.max(1, Math.min(naturalHeight - safeSy, Math.round(crop.sh)));

    let outW = options?.targetWidth ? Math.round(options.targetWidth) : safeSw;
    let outH = options?.targetHeight ? Math.round(options.targetHeight) : safeSh;

    if (!options?.targetWidth && !options?.targetHeight) {
      const scaled = computeScaledDimensions(safeSw, safeSh, options?.maxDimension ?? 1920);
      outW = scaled.width;
      outH = scaled.height;
    }

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context tidak tersedia');
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, safeSx, safeSy, safeSw, safeSh, 0, 0, outW, outH);

    const encoded = await encodeCanvasBestQuality(canvas, {
      preferredFormat: options?.preferredFormat ?? 'webp',
      quality: options?.quality ?? 0.9,
      maxBytes: options?.maxBytes,
    });

    const compressedFile = new File(
      [encoded.blob],
      replaceFileExtension(file.name, encoded.extension),
      { type: encoded.contentType },
    );

    return {
      blob: encoded.blob,
      file: compressedFile,
      contentType: encoded.contentType,
      extension: encoded.extension,
      width: outW,
      height: outH,
      originalSize: file.size,
      compressedSize: encoded.blob.size,
      wasCompressed: true,
    };
  } finally {
    cleanup();
  }
}

async function cropImageToTarget({
  file,
  targetWidth,
  targetHeight,
  targetAspectRatio,
  focus = 'center',
  quality = 0.9,
  preferredFormat = 'webp',
}: {
  file: File;
  targetWidth: number;
  targetHeight: number;
  targetAspectRatio: number;
  focus?: CropFocus;
  quality?: number;
  preferredFormat?: 'webp' | 'jpeg';
}): Promise<CropImageResult> {
  const { image, cleanup } = await loadImageFromFile(file);
  try {
    const naturalWidth = image.naturalWidth || image.width;
    const naturalHeight = image.naturalHeight || image.height;
    if (!naturalWidth || !naturalHeight) {
      throw new Error('Dimensi gambar tidak valid');
    }

    const crop = computeAspectCropRect(naturalWidth, naturalHeight, targetAspectRatio, focus);
    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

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
      crop.sw,
      crop.sh,
      0,
      0,
      targetWidth,
      targetHeight,
    );

    const encoded = await encodeCanvasBestQuality(canvas, { preferredFormat, quality });
    return {
      blob: encoded.blob,
      contentType: encoded.contentType as 'image/webp' | 'image/jpeg',
      extension: encoded.extension as 'webp' | 'jpg',
      width: targetWidth,
      height: targetHeight,
    };
  } finally {
    cleanup();
  }
}

/**
 * Crops any uploaded image to an 800x800 1:1 square WebP (with JPEG fallback).
 */
export async function cropImageToSquare(
  file: File,
  options?: {
    size?: number;
    focus?: CropFocus;
    quality?: number;
  },
): Promise<CropImageResult> {
  const targetSize = Math.max(64, Math.min(1600, options?.size ?? 800));
  return cropImageToTarget({
    file,
    targetWidth: targetSize,
    targetHeight: targetSize,
    targetAspectRatio: 1,
    focus: options?.focus ?? 'center',
    quality: options?.quality ?? 0.9,
    preferredFormat: 'webp',
  });
}

/**
 * Memotong dan menyesuaikan poster pementasan menjadi 900x1600 (9:16 portrait) JPEG.
 */
export async function cropImageToPoster(
  file: File,
  options?: {
    width?: number;
    focus?: CropFocus;
    quality?: number;
  },
): Promise<CropImageResult> {
  const targetWidth = Math.max(360, Math.min(1440, options?.width ?? 900));
  const targetHeight = Math.round((targetWidth * 16) / 9);
  return cropImageToTarget({
    file,
    targetWidth,
    targetHeight,
    targetAspectRatio: 9 / 16,
    focus: options?.focus ?? 'center',
    quality: options?.quality ?? 0.9,
    preferredFormat: 'jpeg',
  });
}
