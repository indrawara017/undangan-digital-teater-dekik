'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { Image as ImageIcon, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { Card, CardContent } from '@/components/ui/card';
import { revalidatePublicContent } from '@/lib/revalidate-client';

interface DesignMainAssetsProps {
  selectedEventId: string;
}

export function DesignMainAssets({ selectedEventId }: DesignMainAssetsProps) {
  const [uploadingImage, setUploadingImage] = useState<string | null>(null);
  const [cacheBust, setCacheBust] = useState<number>(0);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    fileName: string,
    label: string
  ) => {
    const file = e.target.files?.[0];
    if (!file || !selectedEventId) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error('Ukuran file maksimal 5MB.');
      return;
    }

    setUploadingImage(fileName);
    const filePath = `${selectedEventId}/${fileName}`;
    const { error } = await supabase.storage.from('assets').upload(filePath, file, {
      upsert: true,
      cacheControl: '3600',
    });

    if (error) {
      toast.error(`Gagal mengunggah ${label}: ` + error.message);
    } else {
      setFailedImages((prev) => ({ ...prev, [fileName]: false }));
      setCacheBust((c) => c + 1);
      void revalidatePublicContent();
      toast.success(`${label} berhasil diperbarui!`);
    }
    setUploadingImage(null);
  };

  const assetFields = [
    { name: 'design.jpg', label: 'Poster Pementasan' },
    { name: 'background.jpg', label: 'Visual Background' },
    { name: 'ticket.jpg', label: 'Desain Tiket' },
  ];

  return (
    <Card>
      <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
        {assetFields.map((field) => {
          const isFailed = failedImages[field.name];
          const isUploading = uploadingImage === field.name;
          const basePublicUrl = supabase.storage
            .from('assets')
            .getPublicUrl(`${selectedEventId}/${field.name}`).data.publicUrl;
          const imageUrl = cacheBust ? `${basePublicUrl}?t=${cacheBust}` : basePublicUrl;

          return (
            <div key={field.name} className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-xs font-semibold text-foreground">{field.label}</span>
                <span className="text-nano font-mono text-muted-foreground">Maks 5MB</span>
              </div>

              <div className="relative w-full h-52 rounded-lg bg-muted/30 border overflow-hidden group flex items-center justify-center">
                <input
                  type="file"
                  id={`upload-${field.name}`}
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => handleFileUpload(e, field.name, field.label)}
                  disabled={isUploading}
                  className="sr-only"
                />

                {!isFailed ? (
                  <img
                    src={imageUrl}
                    alt={field.label}
                    className="w-full h-full object-contain p-2"
                    onError={() =>
                      setFailedImages((prev) => ({ ...prev, [field.name]: true }))
                    }
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-muted-foreground">
                    <ImageIcon className="size-6" />
                    <span className="text-xs">Belum ada gambar</span>
                  </div>
                )}

                {isUploading && (
                  <div className="absolute inset-0 bg-backdrop/75 backdrop-blur-xs flex items-center justify-center z-10">
                    <div className="size-5 border-2 border-primary-soft border-t-primary rounded-full animate-spin" />
                  </div>
                )}

                <label
                  htmlFor={`upload-${field.name}`}
                  className="absolute inset-0 bg-backdrop/70 backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity hidden sm:flex items-center justify-center cursor-pointer z-10"
                >
                  <span className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold">
                    <UploadCloud className="size-3.5" /> Ganti Gambar
                  </span>
                </label>
              </div>

              <label
                htmlFor={`upload-${field.name}`}
                className="sm:hidden inline-flex items-center justify-center gap-1.5 h-9 rounded-lg border bg-muted/40 text-xs font-medium text-foreground cursor-pointer"
              >
                <UploadCloud className="size-3.5" /> Unggah / Ganti {field.label}
              </label>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
