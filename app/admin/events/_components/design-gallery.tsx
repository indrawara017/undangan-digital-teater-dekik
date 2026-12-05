'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, ImageIcon } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminEmptyState, ConfirmAlertDialog, ImageCropperDialog } from '@/app/admin/_components';
import { compressImageFile, formatBytesToReadable } from '@/lib/image-crop';
import type { StorageFileItem } from '@/lib/types';

export interface DesignGalleryProps {
  eventId: string;
}

export function DesignGallery({ eventId }: DesignGalleryProps) {
  const [items, setItems] = useState<StorageFileItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cacheBust, setCacheBust] = useState(0);
  const [pendingDeletePhoto, setPendingDeletePhoto] = useState<string | null>(null);
  const [pendingCropGalleryFile, setPendingCropGalleryFile] = useState<File | null>(null);

  const loadGallery = useCallback(async () => {
    const { data } = await supabase.storage.from('assets').list(`${eventId}/gallery`);
    return (data || []).filter(
      (f) =>
        f.name !== '.emptyFolderPlaceholder' &&
        f.name !== '.emptyFolder' &&
        /\.(jpg|jpeg|png|webp|gif)$/i.test(f.name)
    );
  }, [eventId]);

  const refreshGallery = useCallback(async () => {
    const filtered = await loadGallery();
    setItems(filtered);
    setLoadingItems(false);
  }, [loadGallery]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    loadGallery().then((filtered) => {
      if (!active) return;
      setItems(filtered);
      setLoadingItems(false);
    });
    return () => {
      active = false;
    };
  }, [eventId, loadGallery]);

  const uploadGalleryFiles = async (files: File[]) => {
    setUploading(true);
    let successCount = 0;
    let lastError = '';

    for (let idx = 0; idx < files.length; idx += 1) {
      const originalFile = files[idx];
      let uploadBody: File | Blob = originalFile;
      let ext = originalFile.name.split('.').pop() || 'webp';
      let contentType: string | undefined = originalFile.type || undefined;

      try {
        const compressed = await compressImageFile(originalFile, {
          maxDimension: 1920,
          quality: 0.9,
          preferredFormat: 'webp',
        });
        uploadBody = compressed.blob;
        ext = compressed.extension;
        contentType = compressed.contentType;
      } catch (err) {
        console.warn('Gallery compression fallback:', err);
      }

      const baseName = originalFile.name.replace(/\.[^/.]+$/, '');
      const safeName =
        baseName.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/-+/g, '-').substring(0, 32) ||
        'foto';
      const filePath = `${eventId}/gallery/${safeName}-${Date.now()}-${idx}.${ext}`;

      const { error } = await supabase.storage
        .from('assets')
        .upload(filePath, uploadBody, { cacheControl: '3600', contentType });

      if (error) {
        lastError = error.message;
      } else {
        successCount += 1;
      }
    }

    if (successCount > 0) {
      toast.success(`${successCount} foto dokumentasi berhasil diunggah ke Galeri!`);
      setCacheBust((c) => c + 1);
      void revalidatePublicContent('events');
      void refreshGallery();
    }
    if (lastError) {
      toast.error('Sebagian foto gagal diunggah: ' + lastError);
    }

    setUploading(false);
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0 || !eventId) return;

    const oversized = files.find((f) => f.size > 15 * 1024 * 1024);
    if (oversized) {
      toast.error(`File "${oversized.name}" melebihi batas maksimal 15MB.`);
      return;
    }

    if (files.length === 1) {
      setPendingCropGalleryFile(files[0]);
      return;
    }

    await uploadGalleryFiles(files);
  };

  const executeDeletePhoto = async () => {
    if (!pendingDeletePhoto) return;
    const { error } = await supabase.storage
      .from('assets')
      .remove([`${eventId}/gallery/${pendingDeletePhoto}`]);

    if (error) {
      toast.error('Gagal menghapus foto: ' + error.message);
    } else {
      toast.success('Foto dokumentasi berhasil dihapus');
      setCacheBust((c) => c + 1);
      void revalidatePublicContent('events');
      void refreshGallery();
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Foto Dokumentasi
            </span>
            <Badge variant="secondary" className="tabular-nums">
              {items.length}
            </Badge>
          </div>

          <div className="relative shrink-0">
            <input
              type="file"
              id="file-gallery"
              accept="image/png, image/jpeg, image/webp, image/gif"
              multiple
              onChange={handleUpload}
              disabled={uploading}
              className="sr-only"
              title="Tambah Foto Galeri"
            />
            <Button size="sm" asChild className="cursor-pointer">
              <label htmlFor="file-gallery">
                <Plus />
                <span>{uploading ? 'Mengunggah...' : 'Tambah Foto'}</span>
              </label>
            </Button>
          </div>
        </div>

        {loadingItems ? (
          <p className="py-6 text-xs text-muted-foreground text-center">
            Memuat foto dokumentasi...
          </p>
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={ImageIcon}
            title="Belum Ada Foto Galeri"
            description="Unggah foto dokumentasi pementasan atau balik layar untuk ditampilkan di halaman publik Galeri."
          />
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-3">
            {items.map((item) => {
              const basePublicUrl = supabase.storage
                .from('assets')
                .getPublicUrl(`${eventId}/gallery/${item.name}`).data.publicUrl;
              const publicUrl = cacheBust ? `${basePublicUrl}?t=${cacheBust}` : basePublicUrl;

              return (
                <div
                  key={item.name}
                  className="group relative aspect-square rounded-lg overflow-hidden bg-muted/30 border"
                >
                  <img
                    src={publicUrl}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-2 right-2 lg:inset-0 lg:top-0 lg:right-0 lg:bg-backdrop/60 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100 transition-opacity flex items-center justify-center">
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => setPendingDeletePhoto(item.name)}
                      aria-label={`Hapus foto ${item.name}`}
                      title="Hapus Foto"
                      className="cursor-pointer shadow-sm lg:size-9"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmAlertDialog
          open={Boolean(pendingDeletePhoto)}
          onOpenChange={(open) => !open && setPendingDeletePhoto(null)}
          title="Hapus foto dokumentasi?"
          description="Foto ini akan dihapus permanen dari galeri pementasan."
          confirmLabel="Hapus Foto"
          onConfirm={executeDeletePhoto}
        />

        <ImageCropperDialog
          file={pendingCropGalleryFile}
          title="Crop & Kompress Foto Galeri"
          initialAspectId="free"
          preferredFormat="webp"
          maxDimension={1920}
          quality={0.9}
          onClose={() => setPendingCropGalleryFile(null)}
          onConfirm={async (result) => {
            setPendingCropGalleryFile(null);
            await uploadGalleryFiles([result.file]);
            toast.info(
              `Ukuran dioptimalkan: ${formatBytesToReadable(result.originalSize)} → ${formatBytesToReadable(result.compressedSize)}`,
            );
          }}
        />
      </CardContent>
    </Card>
  );
}
