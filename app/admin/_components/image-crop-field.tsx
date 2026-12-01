'use client';

import { useState, type ReactNode } from 'react';
import { UploadCloud } from 'lucide-react';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import type { CompressedImageResult, PreferredImageFormat } from '@/lib/image-crop';
import {
  ImageCropperDialog,
  type CropAspectPreset,
} from './lazy-image-cropper-dialog';

export type ImageCropRatio = '1:1' | '9:16' | '4:5' | '16:9' | 'free';

const RATIO_FRAME_CLASS: Record<ImageCropRatio, string> = {
  '1:1': 'aspect-square',
  '9:16': 'aspect-[9/16]',
  '4:5': 'aspect-[4/5]',
  '16:9': 'aspect-video',
  free: 'aspect-square',
};

const RATIO_PRESET_MAP: Record<ImageCropRatio, CropAspectPreset> = {
  '1:1': { id: '1:1', label: '1:1', ratio: 1, targetWidth: 1080, targetHeight: 1080 },
  '9:16': { id: '9:16', label: '9:16', ratio: 9 / 16, targetWidth: 900, targetHeight: 1600 },
  '4:5': { id: '4:5', label: '4:5', ratio: 4 / 5, targetWidth: 1080, targetHeight: 1350 },
  '16:9': { id: '16:9', label: '16:9', ratio: 16 / 9, targetWidth: 1600, targetHeight: 900 },
  free: { id: 'free', label: 'Asli', ratio: null },
};

export interface ImageCropFieldProps {
  id: string;
  label: string;
  ariaLabel?: string;
  ratio?: ImageCropRatio;
  previewUrl?: string | null;
  previewAlt?: string;
  previewFit?: 'cover' | 'contain';
  previewClassName?: string;
  frameClassName?: string;
  accept?: string;
  helperText?: string;
  placeholderIcon?: ReactNode;
  placeholderLabel?: string;
  showHoverOverlay?: boolean;
  onFileChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onCropped?: (result: CompressedImageResult) => void | Promise<void>;
  cropTitle?: string;
  preferredFormat?: PreferredImageFormat;
  maxDimension?: number;
  quality?: number;
  children?: ReactNode;
}

export function ImageCropField({
  id,
  label,
  ariaLabel,
  ratio = '1:1',
  previewUrl = null,
  previewAlt,
  previewFit = 'cover',
  previewClassName,
  frameClassName,
  accept = 'image/png, image/jpeg, image/webp',
  helperText,
  placeholderIcon,
  placeholderLabel,
  showHoverOverlay = false,
  onFileChange,
  onCropped,
  cropTitle,
  preferredFormat = ratio === '9:16' ? 'jpeg' : 'webp',
  maxDimension = ratio === '9:16' ? 1600 : 1080,
  quality = 0.9,
  children,
}: ImageCropFieldProps) {
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);

  const showImage = Boolean(previewUrl) && failedPreviewUrl !== previewUrl;
  const preset = RATIO_PRESET_MAP[ratio];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFailedPreviewUrl(null);
    if (onFileChange) {
      onFileChange(e);
      return;
    }
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file && onCropped) {
      setPendingFile(file);
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div
        className={cn(
          'relative overflow-hidden rounded-xl border border-dashed border-border bg-muted/30 flex items-center justify-center transition-colors hover:border-primary/60 group',
          RATIO_FRAME_CLASS[ratio],
          ratio === '9:16' ? 'w-32 md:w-full rounded-lg' : 'size-24',
          frameClassName,
        )}
      >
        <input
          id={id}
          type="file"
          accept={accept}
          onChange={handleInputChange}
          aria-label={ariaLabel || label}
          className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
        />

        {showImage && previewUrl ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={previewAlt || `Preview ${label}`}
              onError={() => setFailedPreviewUrl(previewUrl)}
              className={cn(
                'h-full w-full transition-all',
                previewFit === 'contain' ? 'object-contain p-2' : 'object-cover',
                previewClassName,
              )}
            />
            {showHoverOverlay && (
              <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 inline-flex items-center justify-center gap-1">
                <UploadCloud className="size-3" />
                Ganti
              </span>
            )}
          </>
        ) : (
          <div className="flex flex-col items-center gap-1 p-2 text-center text-muted-foreground transition-colors group-hover:text-foreground">
            {placeholderIcon ?? <UploadCloud className="size-5" />}
            {placeholderLabel && <span className="text-[11px]">{placeholderLabel}</span>}
          </div>
        )}
      </div>

      {helperText && (
        <span className="text-xs text-muted-foreground text-center truncate max-w-full">
          {helperText}
        </span>
      )}

      {children}

      {onCropped && (
        <ImageCropperDialog
          file={pendingFile}
          title={cropTitle || `Crop ${label} (${preset.label})`}
          aspectPresets={[preset]}
          initialAspectId={preset.id}
          preferredFormat={preferredFormat}
          maxDimension={maxDimension}
          quality={quality}
          onClose={() => setPendingFile(null)}
          onConfirm={async (result) => {
            await onCropped(result);
            setPendingFile(null);
          }}
        />
      )}
    </div>
  );
}
