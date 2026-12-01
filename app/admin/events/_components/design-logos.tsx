'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, Layers } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { compressImageFile } from '@/lib/image-crop';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminEmptyState, ConfirmAlertDialog } from '@/app/admin/_components';
import type { StorageFileItem } from '@/lib/types';

export interface DesignLogosProps {
  eventId: string;
}

export function DesignLogos({ eventId }: DesignLogosProps) {
  const [items, setItems] = useState<StorageFileItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [cacheBust, setCacheBust] = useState(0);
  const [pendingDeleteLogo, setPendingDeleteLogo] = useState<string | null>(null);

  const loadLogos = useCallback(async () => {
    const { data } = await supabase.storage.from('assets').list(`${eventId}/logos`);
    return (data || []).filter(
      (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
    );
  }, [eventId]);

  const refreshLogos = useCallback(async () => {
    const filtered = await loadLogos();
    setItems(filtered);
    setLoadingItems(false);
  }, [loadLogos]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    loadLogos().then((filtered) => {
      if (!active) return;
      setItems(filtered);
      setLoadingItems(false);
    });
    return () => {
      active = false;
    };
  }, [eventId, loadLogos]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !eventId) return;
    setUploading(true);

    let uploadBody: File | Blob = file;
    let ext = file.name.split('.').pop() || 'png';
    let contentType: string | undefined = file.type || undefined;

    try {
      const isSvgOrGif =
        file.type === 'image/svg+xml' || file.type === 'image/gif';
      if (!isSvgOrGif) {
        const compressed = await compressImageFile(file, {
          maxDimension: 1200,
          quality: 0.9,
          preferredFormat: file.type === 'image/png' ? 'webp' : 'webp',
        });
        uploadBody = compressed.blob;
        ext = compressed.extension;
        contentType = compressed.contentType;
      }
    } catch (err) {
      console.warn('Logo compression fallback:', err);
    }

    const baseName = file.name.replace(/\.[^/.]+$/, '');
    const safeName = baseName.replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 30) || 'logo';
    const filePath = `${eventId}/logos/${safeName}---${Date.now()}.${ext}`;

    const { error } = await supabase.storage
      .from('assets')
      .upload(filePath, uploadBody, { cacheControl: '3600', contentType });
    if (error) {
      toast.error('Gagal mengunggah logo: ' + error.message);
    } else {
      toast.success('Logo berhasil diunggah!');
      setCacheBust((c) => c + 1);
      void revalidatePublicContent('events');
      void refreshLogos();
    }

    setUploading(false);
    e.target.value = '';
  };

  const executeDeleteLogo = async () => {
    if (!pendingDeleteLogo) return;
    const { error } = await supabase.storage
      .from('assets')
      .remove([`${eventId}/logos/${pendingDeleteLogo}`]);
    if (error) {
      toast.error('Gagal menghapus logo: ' + error.message);
    } else {
      toast.success('Logo berhasil dihapus');
      setCacheBust((c) => c + 1);
      void revalidatePublicContent('events');
      void refreshLogos();
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Daftar Logo</span>
            <Badge variant="secondary" className="tabular-nums">
              {items.length}
            </Badge>
          </div>

          <div className="relative shrink-0">
            <input
              type="file"
              id="file-logos"
              accept="image/png, image/jpeg, image/svg+xml, image/webp"
              onChange={handleUpload}
              disabled={uploading}
              className="sr-only"
              title="Tambah Logo"
            />
            <Button size="sm" asChild className="cursor-pointer">
              <label htmlFor="file-logos">
                <Plus />
                <span>{uploading ? 'Mengunggah...' : 'Tambah Logo'}</span>
              </label>
            </Button>
          </div>
        </div>

        {loadingItems ? (
          <p className="py-6 text-xs text-muted-foreground text-center">
            Memuat daftar logo...
          </p>
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={Layers}
            title="Belum Ada Logo"
            description="Unggah logo komunitas, tim kolaborator, atau identitas visual pementasan."
          />
        ) : (
          <div className="divide-y rounded-lg border bg-muted/20">
            {items.map((item, idx) => {
              const displayName = item.name.split('---')[0];
              const basePublicUrl = supabase.storage
                .from('assets')
                .getPublicUrl(`${eventId}/logos/${item.name}`).data.publicUrl;
              const publicUrl = cacheBust ? `${basePublicUrl}?t=${cacheBust}` : basePublicUrl;

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-micro font-mono text-muted-foreground w-5 text-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="size-9 rounded-md bg-background border p-1 flex items-center justify-center shrink-0">
                      <img
                        src={publicUrl}
                        alt={displayName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-xs font-medium text-foreground truncate">
                      {displayName}
                    </span>
                  </div>

                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    onClick={() => setPendingDeleteLogo(item.name)}
                    aria-label={`Hapus logo ${displayName}`}
                    title="Hapus Logo"
                    className="cursor-pointer"
                  >
                    <Trash2 />
                  </Button>
                </div>
              );
            })}
          </div>
        )}

        <ConfirmAlertDialog
          open={Boolean(pendingDeleteLogo)}
          onOpenChange={(open) => !open && setPendingDeleteLogo(null)}
          title={`Hapus logo "${pendingDeleteLogo?.split('---')[0] || ''}"?`}
          description="File logo akan dihapus dari penyimpanan pementasan ini."
          confirmLabel="Hapus Logo"
          onConfirm={executeDeleteLogo}
        />
      </CardContent>
    </Card>
  );
}
