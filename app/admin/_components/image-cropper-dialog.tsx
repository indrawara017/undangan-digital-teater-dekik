'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Loader2, RotateCcw, Upload, ZoomIn, ZoomOut } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  computeInteractiveCropRect,
  cropAndCompressImage,
  type CompressedImageResult,
  type PreferredImageFormat,
} from '@/lib/image-crop';
import { cn } from '@/lib/utils';

export interface CropAspectPreset {
  id: string;
  label: string;
  ratio: number | null;
  targetWidth?: number;
  targetHeight?: number;
}

export const DEFAULT_ASPECT_PRESETS: CropAspectPreset[] = [
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 },
  { id: '9:16', label: '9:16', ratio: 9 / 16 },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: 'free', label: 'Asli', ratio: null },
];

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const FRAME_MAX_HEIGHT = 380;

interface ViewState {
  zoom: number;
  x: number;
  y: number;
}

type Gesture =
  | { mode: 'pan'; startX: number; startY: number; origX: number; origY: number }
  | { mode: 'pinch'; startDist: number; origView: ViewState };

export interface ImageCropperDialogProps {
  file: File | null;
  onClose: () => void;
  onConfirm: (result: CompressedImageResult) => void | Promise<void>;
  title?: string;
  aspectPresets?: CropAspectPreset[];
  initialAspectId?: string;
  preferredFormat?: PreferredImageFormat;
  maxDimension?: number;
  quality?: number;
  maxBytes?: number;
}

const DEFAULT_VIEW: ViewState = { zoom: 1, x: 0, y: 0 };

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, value));
}

export function ImageCropperDialog({
  file,
  onClose,
  onConfirm,
  title = 'Sesuaikan Foto',
  aspectPresets = DEFAULT_ASPECT_PRESETS,
  initialAspectId,
  preferredFormat = 'webp',
  maxDimension = 1600,
  quality = 0.9,
  maxBytes,
}: ImageCropperDialogProps) {
  const presets = aspectPresets.length > 0 ? aspectPresets : DEFAULT_ASPECT_PRESETS;
  const [selectedAspectId, setSelectedAspectId] = useState<string>(
    () => initialAspectId || presets[0].id,
  );
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(
    null,
  );
  const [view, setView] = useState<ViewState>(DEFAULT_VIEW);
  const [containerWidth, setContainerWidth] = useState(340);
  const [processing, setProcessing] = useState(false);
  const [dragging, setDragging] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const gestureRef = useRef<Gesture | null>(null);

  const objectUrl = useMemo(() => {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return null;
    }
    return URL.createObjectURL(file);
  }, [file]);

  useEffect(() => {
    return () => {
      if (objectUrl && typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [objectUrl]);

  // Lebar frame mengikuti lebar dialog agar tetap pas di layar ponsel.
  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect.width;
      if (width) setContainerWidth(Math.round(width));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [file]);

  const activePreset =
    presets.find((p) => p.id === selectedAspectId) ??
    presets.find((p) => p.id === initialAspectId) ??
    presets[0];

  const ratio =
    activePreset.ratio ??
    (naturalSize && naturalSize.height > 0 ? naturalSize.width / naturalSize.height : 1);

  const frame = useMemo(() => {
    const maxW = Math.max(200, containerWidth);
    let w = maxW;
    let h = w / ratio;
    if (h > FRAME_MAX_HEIGHT) {
      h = FRAME_MAX_HEIGHT;
      w = h * ratio;
    }
    return { width: Math.round(w), height: Math.round(h) };
  }, [ratio, containerWidth]);

  // Ukuran dasar gambar (zoom 1) yang menutupi seluruh frame.
  const base = useMemo(() => {
    if (!naturalSize) return { width: frame.width, height: frame.height };
    const scale = Math.max(frame.width / naturalSize.width, frame.height / naturalSize.height);
    return { width: naturalSize.width * scale, height: naturalSize.height * scale };
  }, [naturalSize, frame]);

  const clampView = (next: ViewState): ViewState => {
    const zoom = clampZoom(next.zoom);
    const maxX = Math.max(0, (base.width * zoom - frame.width) / 2);
    const maxY = Math.max(0, (base.height * zoom - frame.height) / 2);
    return {
      zoom,
      x: Math.max(-maxX, Math.min(maxX, next.x)),
      y: Math.max(-maxY, Math.min(maxY, next.y)),
    };
  };

  // Zoom terhadap titik tengah frame sambil mempertahankan posisi relatif.
  const zoomTo = (current: ViewState, nextZoom: number): ViewState => {
    const zoom = clampZoom(nextZoom);
    const factor = zoom / current.zoom;
    return clampView({ zoom, x: current.x * factor, y: current.y * factor });
  };

  const shown = clampView(view);

  // Scroll mouse untuk zoom (listener non-pasif agar halaman tidak ikut bergulir).
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.08 : 1 / 1.08;
      setView((v) => {
        const z = clampZoom(v.zoom * factor);
        const f = z / v.zoom;
        const maxX = Math.max(0, (base.width * z - frame.width) / 2);
        const maxY = Math.max(0, (base.height * z - frame.height) / 2);
        return {
          zoom: z,
          x: Math.max(-maxX, Math.min(maxX, v.x * f)),
          y: Math.max(-maxY, Math.min(maxY, v.y * f)),
        };
      });
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [base, frame, objectUrl]);

  const startGesture = (current: ViewState) => {
    const pts = Array.from(pointersRef.current.values());
    if (pts.length >= 2) {
      const [a, b] = pts;
      gestureRef.current = {
        mode: 'pinch',
        startDist: Math.hypot(b.x - a.x, b.y - a.y) || 1,
        origView: current,
      };
    } else if (pts.length === 1) {
      gestureRef.current = {
        mode: 'pan',
        startX: pts[0].x,
        startY: pts[0].y,
        origX: current.x,
        origY: current.y,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!naturalSize || processing) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    startGesture(shown);
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const gesture = gestureRef.current;
    if (!gesture) return;

    if (gesture.mode === 'pan') {
      const next = clampView({
        zoom: shown.zoom,
        x: gesture.origX + (e.clientX - gesture.startX),
        y: gesture.origY + (e.clientY - gesture.startY),
      });
      setView(next);
      return;
    }

    const [a, b] = Array.from(pointersRef.current.values());
    if (!a || !b) return;
    const dist = Math.hypot(b.x - a.x, b.y - a.y);
    setView(zoomTo(gesture.origView, gesture.origView.zoom * (dist / gesture.startDist)));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
    startGesture(shown);
    if (pointersRef.current.size === 0) setDragging(false);
  };

  const handleReset = () => setView(DEFAULT_VIEW);

  const handleApply = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const cropRect = computeInteractiveCropRect({
        naturalWidth: naturalSize?.width || 1000,
        naturalHeight: naturalSize?.height || 1000,
        frameWidth: frame.width,
        frameHeight: frame.height,
        zoom: shown.zoom,
        offsetX: shown.x,
        offsetY: shown.y,
      });

      const result = await cropAndCompressImage(file, cropRect, {
        targetWidth: activePreset.targetWidth,
        targetHeight: activePreset.targetHeight,
        maxDimension,
        quality,
        preferredFormat,
        maxBytes,
      });
      await onConfirm(result);
    } catch (err) {
      toast.error(
        'Gagal memproses foto: ' + (err instanceof Error ? err.message : 'Coba lagi'),
      );
    } finally {
      setProcessing(false);
    }
  };

  const imgLeft = (frame.width - base.width) / 2;
  const imgTop = (frame.height - base.height) / 2;

  return (
    <Dialog open={Boolean(file)} onOpenChange={(open) => !open && !processing && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader centered>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        <DialogBody className="space-y-4">
          {presets.length > 1 && (
            <div
              className="flex flex-wrap items-center justify-center gap-1.5"
              role="group"
              aria-label="Pilih rasio aspek crop"
            >
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setSelectedAspectId(preset.id);
                    handleReset();
                  }}
                  aria-pressed={activePreset.id === preset.id}
                  className={cn(
                    'rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer',
                    activePreset.id === preset.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-background text-muted-foreground hover:text-foreground',
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          )}

          <div ref={containerRef} className="w-full flex justify-center">
            <div
              ref={frameRef}
              style={{ width: frame.width, height: frame.height }}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
              onDoubleClick={handleReset}
              className={cn(
                'relative overflow-hidden rounded-xl bg-black touch-none select-none',
                dragging ? 'cursor-grabbing' : 'cursor-grab',
              )}
              aria-label="Area crop gambar"
            >
              {objectUrl && (
                <img
                  src={objectUrl}
                  alt="Pratinjau crop"
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    setNaturalSize({
                      width: img.naturalWidth || img.width || 1000,
                      height: img.naturalHeight || img.height || 1000,
                    });
                    setView(DEFAULT_VIEW);
                  }}
                  style={{
                    width: base.width,
                    height: base.height,
                    left: imgLeft,
                    top: imgTop,
                    transform: `translate3d(${shown.x}px, ${shown.y}px, 0) scale(${shown.zoom})`,
                    transformOrigin: 'center center',
                    willChange: 'transform',
                    transition: dragging ? 'none' : 'transform 120ms ease-out',
                  }}
                  className="absolute max-w-none pointer-events-none"
                />
              )}

              <div
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-3 transition-opacity',
                  dragging ? 'opacity-100' : 'opacity-40',
                )}
              >
                {Array.from({ length: 9 }).map((_, idx) => (
                  <div key={idx} className="border border-white/25" />
                ))}
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-xl ring-2 ring-inset ring-white/70"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-1">
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              aria-label="Perkecil zoom"
              onClick={() => setView((v) => zoomTo(v, v.zoom / 1.15))}
              disabled={shown.zoom <= MIN_ZOOM}
              className="cursor-pointer shrink-0"
            >
              <ZoomOut className="size-3.5" />
            </Button>
            <input
              type="range"
              aria-label="Zoom crop gambar"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={0.01}
              value={shown.zoom}
              onChange={(e) => {
                const next = parseFloat(e.target.value);
                setView((v) => zoomTo(v, next));
              }}
              className="flex-1 accent-primary cursor-pointer"
            />
            <Button
              type="button"
              size="icon-xs"
              variant="outline"
              aria-label="Perbesar zoom"
              onClick={() => setView((v) => zoomTo(v, v.zoom * 1.15))}
              disabled={shown.zoom >= MAX_ZOOM}
              className="cursor-pointer shrink-0"
            >
              <ZoomIn className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label="Reset posisi crop"
              onClick={handleReset}
              className="cursor-pointer shrink-0"
            >
              <RotateCcw className="size-3.5" />
            </Button>
          </div>
        </DialogBody>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={processing}
            className="cursor-pointer"
          >
            Batal
          </Button>
          <Button
            type="button"
            onClick={handleApply}
            disabled={processing}
            className="cursor-pointer"
          >
            {processing ? <Loader2 className="animate-spin" /> : <Upload />}
            <span>{processing ? 'Mengunggah...' : 'Upload'}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
