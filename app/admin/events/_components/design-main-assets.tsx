'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Image as ImageIcon, Loader2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { ImageCropperDialog, type CropAspectPreset } from '@/app/admin/_components';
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

interface AssetFieldConfig {
  name: 'design.jpg' | 'background.jpg' | 'ticket.jpg';
  label: string;
  cropTitle: string;
  initialAspectId: string;
  aspectPresets: CropAspectPreset[];
}

const MAX_ASSET_FILE_BYTES = 15 * 1024 * 1024;

const ASSET_FIELDS: readonly AssetFieldConfig[] = [
  {
    name: 'design.jpg',
    label: 'Poster Pementasan (9:16)',
    cropTitle: 'Crop Poster Pementasan (9:16)',
    initialAspectId: '9:16',
    aspectPresets: [
      {
        id: '9:16',
        label: '9:16 Portrait',
        ratio: 9 / 16,
        targetWidth: 900,
        targetHeight: 1600,
      },
    ],
  },
  {
    name: 'background.jpg',
    label: 'Visual Background',
    cropTitle: 'Sesuaikan Visual Background',
    initialAspectId: 'free',
    aspectPresets: [{ id: 'free', label: 'Asli', ratio: null }],
  },
  {
    name: 'ticket.jpg',
    label: 'Desain Tiket (16:9)',
    cropTitle: 'Crop Desain Tiket (16:9)',
    initialAspectId: '16:9',
    aspectPresets: [
      {
        id: '16:9',
        label: '16:9 Landscape',
        ratio: 16 / 9,
        targetWidth: 1600,
        targetHeight: 900,
      },
    ],
  },
];

export function DesignMainAssets({ selectedEventId }: DesignMainAssetsProps) {
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [resolvedAssets, setResolvedAssets] = useState<Record<string, ResolvedAssetState>>({});
  const [failedUrls, setFailedUrls] = useState<Record<string, string>>({});
  const [pendingAssetCrop, setPendingAssetCrop] = useState<{
    file: File;
    field: AssetFieldConfig;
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
    field: AssetFieldConfig,
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedEventId) return;

    if (file.size > MAX_ASSET_FILE_BYTES) {
      toast.error('Ukuran file maksimal 15MB.');
      return;
    }

    setPendingAssetCrop({ file, field });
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

  const renderAssetCard = (field: AssetFieldConfig) => {
    const isPoster = field.name === 'design.jpg';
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
      <div
        key={field.name}
        className="w-full p-3.5 sm:p-4 flex flex-col gap-3"
      >
        <div className="flex items-center justify-between gap-2 min-w-0">
          <h3 className="text-sm font-semibold text-foreground truncate">
            {field.label}
          </h3>
        </div>

        <div className="flex-1 flex items-center justify-center">
          <div
            className={cn(
              'relative overflow-hidden group flex items-center justify-center',
              isPoster
                ? 'w-full max-w-[200px] sm:max-w-[220px] lg:max-w-[210px] mx-auto aspect-[9/16]'
                : 'w-full aspect-[16/9]',
            )}
          >
            <input
              type="file"
              id={`upload-${field.name}`}
              accept="image/png, image/jpeg, image/webp"
              onChange={(e) => handleFileUpload(e, field)}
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
              className="absolute inset-0 bg-background/75 backdrop-blur-sm opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity hidden lg:flex items-center justify-center cursor-pointer z-10"
            >
              <span className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-semibold shadow-sm">
                <UploadCloud className="size-3.5" />
                Ganti Gambar
              </span>
            </label>
          </div>
        </div>

        <label
          htmlFor={`upload-${field.name}`}
          className="lg:hidden inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border border-border/60 bg-background/80 text-xs font-medium text-foreground cursor-pointer hover:bg-muted transition-colors"
        >
          <UploadCloud className="size-3.5" />
          Unggah / Ganti
        </label>
      </div>
    );
  };

  return (
    <div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-4 xl:col-span-3 flex">
          {renderAssetCard(ASSET_FIELDS[0])}
        </div>
        <div className="lg:col-span-8 xl:col-span-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {renderAssetCard(ASSET_FIELDS[1])}
          {renderAssetCard(ASSET_FIELDS[2])}
        </div>
      </div>

      <ImageCropperDialog
        key={pendingAssetCrop?.field.name || 'asset-cropper'}
        file={pendingAssetCrop?.file ?? null}
        title={pendingAssetCrop?.field.cropTitle || 'Crop Gambar'}
        aspectPresets={pendingAssetCrop?.field.aspectPresets}
        initialAspectId={pendingAssetCrop?.field.initialAspectId}
        preferredFormat="jpeg"
        maxDimension={1920}
        quality={0.9}
        onClose={() => setPendingAssetCrop(null)}
        onConfirm={async (result) => {
          if (!pendingAssetCrop) return;
          const { field } = pendingAssetCrop;
          setPendingAssetCrop(null);
          await uploadProcessedAsset(
            field.name,
            field.label,
            result.blob,
            result.contentType,
            result.originalSize,
            result.compressedSize,
          );
        }}
      />
    </div>
  );
}
