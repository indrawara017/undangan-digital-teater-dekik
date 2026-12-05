'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Image as ImageIcon, Loader2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { ImageCropperDialog } from '@/app/admin/_components';
import { extractStorageTimestamp, findEventAssetFile } from '@/lib/assets';
import { formatBytesToReadable } from '@/lib/image-crop';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { cn } from '@/lib/utils';

interface DesignMainAssetsProps {
  selectedEventId: string;
}

interface ResolvedAssetState {
  fileName: string;
  version?: number;
  exists: boolean;
}

const ASSET_FIELDS = [
  { name: 'design.jpg', label: 'Poster Pementasan (9:16)' },
  { name: 'background.jpg', label: 'Visual Background' },
  { name: 'ticket.jpg', label: 'Desain Tiket (16:9)' },
] as const;

export function DesignMainAssets({ selectedEventId }: DesignMainAssetsProps) {
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [resolvedAssets, setResolvedAssets] = useState<Record<string, ResolvedAssetState>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, string>>({});
  const [pendingAssetCrop, setPendingAssetCrop] = useState<{
    file: File;
    fileName: string;
    label: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    const inspectStorageAssets = async () => {
      try {
        const bucket = supabase.storage.from('assets');
        if (typeof bucket.list !== 'function') {
          if (active) {
            setResolvedAssets({});
            setLoadingList(false);
          }
          return;
        }

        const { data } = await bucket.list(selectedEventId, { limit: 50 });
        if (!active) return;

        if (!Array.isArray(data)) {
          setResolvedAssets({});
          return;
        }

        const nextMap: Record<string, ResolvedAssetState> = {};
        for (const field of ASSET_FIELDS) {
          const match = findEventAssetFile(data, field.name);
          nextMap[field.name] = match
            ? {
                fileName: match.name,
                version: extractStorageTimestamp(match),
                exists: true,
              }
            : { fileName: field.name, exists: false };
        }
        setResolvedAssets(nextMap);
      } catch {
        if (active) setResolvedAssets({});
      } finally {
        if (active) setLoadingList(false);
      }
    };

    void inspectStorageAssets();
    return () => {
      active = false;
    };
  }, [selectedEventId]);

  const handleFileUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    fileName: string,
    label: string,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedEventId) return;

    if (file.size > 15 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 15MB.');
      return;
    }

    setPendingAssetCrop({ file, fileName, label });
  };

  const uploadProcessedAsset = async (
    fileName: string,
    label: string,
    uploadBody: Blob,
    contentType: string,
    originalSize: number,
    compressedSize: number,
  ) => {
    setUploadingImage(fileName);
    const { error } = await supabase.storage
      .from('assets')
      .upload(`${selectedEventId}/${fileName}`, uploadBody, {
        upsert: true,
        cacheControl: '60',
        contentType,
      });

    if (error) {
      toast.error(`Gagal mengunggah ${label}: ${error.message}`);
    } else {
      setResolvedAssets((prev) => ({
        ...prev,
        [fileName]: {
          fileName,
          version: (prev[fileName]?.version ?? 0) + 1,
          exists: true,
        },
      }));
      setFailedUrls((prev) => {
        const next = { ...prev };
        delete next[fileName];
        return next;
      });
      void revalidatePublicContent('events');
      toast.success(
        `${label} diperbarui (${formatBytesToReadable(originalSize)} → ${formatBytesToReadable(compressedSize)})`,
      );
    }
    setUploadingImage(null);
  };

  return (
    <Card className="border-0 shadow-none bg-transparent">
      <CardContent className="px-0 grid grid-cols-1 md:grid-cols-3 gap-6">
        {ASSET_FIELDS.map((field) => {
          const isPoster = field.name === 'design.jpg';
          const isTicket = field.name === 'ticket.jpg';
          const isUploading = uploadingImage === field.name;
          const resolved = resolvedAssets[field.name];
          const targetFileName = resolved?.fileName || field.name;
          const basePublicUrl = supabase.storage
            .from('assets')
            .getPublicUrl(`${selectedEventId}/${targetFileName}`).data.publicUrl;
          const imageUrl = resolved?.version
            ? `${basePublicUrl}?t=${resolved.version}`
            : basePublicUrl;
          const hasFailedCurrent = failedUrls[field.name] === imageUrl;
          const shouldRenderImage =
            !loadingList && (resolved ? resolved.exists : true) && !hasFailedCurrent;

          return (
            <div key={field.name} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-foreground">{field.label}</h3>
                <span className="text-[11px] font-mono text-muted-foreground shrink-0">
                  Maks 15MB
                </span>
              </div>

              <div
                className={cn(
                  'relative rounded-xl border border-dashed border-border/70 bg-muted/30 overflow-hidden group flex items-center justify-center',
                  isPoster
                    ? 'w-full max-w-[190px] mx-auto aspect-[9/16]'
                    : isTicket
                      ? 'w-full aspect-[16/9]'
                      : 'w-full h-52',
                )}
              >
                <input
                  type="file"
                  id={`upload-${field.name}`}
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => handleFileUpload(e, field.name, field.label)}
                  disabled={isUploading}
                  className="sr-only"
                />

                {loadingList ? (
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                ) : shouldRenderImage ? (
                  <img
                    src={imageUrl}
                    alt={field.label}
                    className="w-full h-full object-cover object-center"
                    onError={() =>
                      setFailedUrls((prev) => ({ ...prev, [field.name]: imageUrl }))
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-muted-foreground p-4 text-center">
                    <ImageIcon className="size-6 opacity-60" />
                    <span className="text-xs">Belum ada gambar</span>
                  </div>
                )}

                {isUploading && (
                  <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-10">
                    <Loader2 className="size-6 animate-spin text-primary" />
                  </div>
                )}

                <label
                  htmlFor={`upload-${field.name}`}
                  className="absolute inset-0 bg-background/75 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center justify-center cursor-pointer z-10"
                >
                  <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shadow-sm">
                    <UploadCloud className="size-3.5" />
                    Ganti Gambar
                  </span>
                </label>
              </div>

              <label
                htmlFor={`upload-${field.name}`}
                className="sm:hidden inline-flex items-center justify-center gap-1.5 h-9 rounded-lg bg-muted/60 text-xs font-medium text-foreground cursor-pointer hover:bg-muted transition-colors"
              >
                <UploadCloud className="size-3.5" />
                Unggah / Ganti
              </label>
            </div>
          );
        })}
      </CardContent>

      <ImageCropperDialog
        key={pendingAssetCrop?.fileName || 'asset-cropper'}
        file={pendingAssetCrop?.file ?? null}
        title={
          pendingAssetCrop?.fileName === 'background.jpg'
            ? 'Sesuaikan Visual Background'
            : `Crop ${pendingAssetCrop?.label || 'Gambar'}`
        }
        aspectPresets={
          pendingAssetCrop?.fileName === 'design.jpg'
            ? [
                {
                  id: '9:16',
                  label: '9:16 Portrait',
                  ratio: 9 / 16,
                  targetWidth: 900,
                  targetHeight: 1600,
                },
              ]
            : pendingAssetCrop?.fileName === 'ticket.jpg'
              ? [
                  {
                    id: '16:9',
                    label: '16:9 Landscape',
                    ratio: 16 / 9,
                    targetWidth: 1600,
                    targetHeight: 900,
                  },
                ]
              : [{ id: 'free', label: 'Asli', ratio: null }]
        }
        initialAspectId={
          pendingAssetCrop?.fileName === 'design.jpg'
            ? '9:16'
            : pendingAssetCrop?.fileName === 'ticket.jpg'
              ? '16:9'
              : 'free'
        }
        preferredFormat="jpeg"
        maxDimension={1920}
        quality={0.9}
        onClose={() => setPendingAssetCrop(null)}
        onConfirm={async (result) => {
          if (!pendingAssetCrop) return;
          const target = pendingAssetCrop;
          setPendingAssetCrop(null);
          await uploadProcessedAsset(
            target.fileName,
            target.label,
            result.blob,
            result.contentType,
            result.originalSize,
            result.compressedSize,
          );
        }}
      />
    </Card>
  );
}
