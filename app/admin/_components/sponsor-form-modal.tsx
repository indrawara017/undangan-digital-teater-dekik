'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import { Loader2, UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { parseSponsorDisplayName } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { getSponsorPublicUrl, saveSponsorAsset } from '@/lib/sponsor-storage';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

export interface SponsorFormModalProps {
  open: boolean;
  storagePrefix: string;
  editingFileName: string | null;
  cacheBust: number;
  onClose: () => void;
  onSaved: () => void;
}

function revokePreviewBlob(url: string | null) {
  if (url && url.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function SponsorFormInner({
  storagePrefix,
  editingFileName,
  cacheBust,
  onClose,
  onSaved,
}: Omit<SponsorFormModalProps, 'open'>) {
  const [sponsorNameInput, setSponsorNameInput] = useState(() =>
    editingFileName ? parseSponsorDisplayName(editingFileName) : ''
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(() =>
    editingFileName
      ? getSponsorPublicUrl(storagePrefix, editingFileName, cacheBust)
      : null
  );
  const [saving, setSaving] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleClose = () => {
    if (saving) return;
    revokePreviewBlob(previewUrl);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const result = await saveSponsorAsset({
      storagePrefix,
      name: sponsorNameInput,
      file: selectedFile,
      editingFileName,
    });
    setSaving(false);

    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    if (result.action === 'updated') {
      toast.success('Sponsor dan logo berhasil diperbarui!');
    } else if (result.action === 'renamed') {
      toast.success('Nama sponsor berhasil diperbarui!');
    } else if (result.action === 'created') {
      toast.success(`Sponsor "${sponsorNameInput.trim()}" berhasil ditambahkan!`);
    }

    void revalidatePublicContent('sponsors');
    revokePreviewBlob(previewUrl);
    onSaved();
    onClose();
  };

  return (
    <Dialog open onOpenChange={(nextOpen) => !nextOpen && handleClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader centered>
          <DialogTitle>
            {editingFileName ? 'Edit Sponsor' : 'Tambah Sponsor'}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <DialogBody className="space-y-4">
            <div className="flex flex-col items-center gap-2">
              <Label htmlFor="sponsor-file">Logo Sponsor</Label>
              <div className="relative size-24 aspect-square overflow-hidden rounded-xl border border-dashed border-border bg-muted/30 flex items-center justify-center transition-colors hover:border-primary/60 group">
                <input
                  ref={fileInputRef}
                  id="sponsor-file"
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml, image/webp"
                  aria-label="Unggah logo sponsor"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    if (file) {
                      revokePreviewBlob(previewUrl);
                      setSelectedFile(file);
                      setPreviewUrl(URL.createObjectURL(file));
                    }
                  }}
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                {previewUrl ? (
                  <Image
                    src={previewUrl}
                    alt="Preview logo sponsor"
                    width={96}
                    height={96}
                    unoptimized
                    className="h-full w-full object-contain p-2"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 p-2 text-center">
                    <UploadCloud className="size-5 text-muted-foreground transition-colors group-hover:text-foreground" />
                  </div>
                )}
              </div>
              <span className="text-xs text-muted-foreground text-center truncate max-w-full">
                {selectedFile ? selectedFile.name : 'Ketuk bingkai untuk unggah'}
              </span>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sponsor-name">Nama Instansi / Mitra</Label>
              <Input
                id="sponsor-name"
                type="text"
                placeholder="Masukkan nama sponsor"
                value={sponsorNameInput}
                onChange={(e) => setSponsorNameInput(e.target.value)}
                required
                autoFocus
              />
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={saving}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                saving ||
                !sponsorNameInput.trim() ||
                (!editingFileName && !selectedFile)
              }
              className="cursor-pointer"
            >
              {saving && <Loader2 className="animate-spin" />}
              <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function SponsorFormModal({
  open,
  storagePrefix,
  editingFileName,
  cacheBust,
  onClose,
  onSaved,
}: SponsorFormModalProps) {
  if (!open) return null;
  return (
    <SponsorFormInner
      key={`${storagePrefix}:${editingFileName ?? 'new'}:${cacheBust}`}
      storagePrefix={storagePrefix}
      editingFileName={editingFileName}
      cacheBust={cacheBust}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
