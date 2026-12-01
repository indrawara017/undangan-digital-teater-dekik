'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { parseSponsorDisplayName } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { getSponsorPublicUrl, saveSponsorAsset } from '@/lib/sponsor-storage';
import { AdminFormModal, ImageCropField } from '@/app/admin/_components';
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
    editingFileName ? parseSponsorDisplayName(editingFileName) : '',
  );
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(() =>
    editingFileName
      ? getSponsorPublicUrl(storagePrefix, editingFileName, cacheBust)
      : null,
  );
  const [saving, setSaving] = useState(false);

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
    <AdminFormModal
      open
      onClose={handleClose}
      title={editingFileName ? 'Edit Sponsor' : 'Tambah Sponsor'}
      onSubmit={handleSubmit}
      saving={saving}
      submitDisabled={!sponsorNameInput.trim() || (!editingFileName && !selectedFile)}
      contentClassName="sm:max-w-sm"
    >
      <ImageCropField
        id="sponsor-file"
        label="Logo Sponsor"
        ariaLabel="Unggah logo sponsor"
        ratio="1:1"
        accept="image/png, image/jpeg, image/svg+xml, image/webp"
        previewUrl={previewUrl}
        previewAlt="Preview logo sponsor"
        previewFit="contain"
        helperText={selectedFile ? selectedFile.name : 'Ketuk bingkai untuk unggah'}
        onFileChange={(e) => {
          const file = e.target.files?.[0] || null;
          if (file) {
            revokePreviewBlob(previewUrl);
            setSelectedFile(file);
            setPreviewUrl(URL.createObjectURL(file));
          }
        }}
      />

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
    </AdminFormModal>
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
      key={`${storagePrefix}::${editingFileName ?? 'new'}`}
      storagePrefix={storagePrefix}
      editingFileName={editingFileName}
      cacheBust={cacheBust}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}
