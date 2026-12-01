'use client';

import dynamic from 'next/dynamic';
import type { ImageCropperDialogProps } from './image-cropper-dialog';

const DynamicImageCropperDialog = dynamic(
  () => import('./image-cropper-dialog').then((m) => m.ImageCropperDialog),
  { ssr: false },
);

export type { CropAspectPreset, ImageCropperDialogProps } from './image-cropper-dialog';

/**
 * Pembungkus dynamic import untuk ImageCropperDialog agar pustaka crop & canvas
 * baru diunduh saat pengguna benar-benar memilih berkas gambar.
 */
export function ImageCropperDialog(props: ImageCropperDialogProps) {
  if (!props.file) return null;
  return <DynamicImageCropperDialog {...props} />;
}
