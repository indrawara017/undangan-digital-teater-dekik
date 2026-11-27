'use client';

import { UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CastMember } from './types';

interface AnggotaAddProps {
  isOpen: boolean;
  onClose: () => void;
  editingMember: CastMember | null;
  nameInput: string;
  setNameInput: (val: string) => void;
  positionInput: string;
  setPositionInput: (val: string) => void;
  previewUrl: string | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}

export function AnggotaAdd({
  isOpen,
  onClose,
  editingMember,
  nameInput,
  setNameInput,
  positionInput,
  setPositionInput,
  previewUrl,
  onFileChange,
  onSave,
  saving,
}: AnggotaAddProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-sm max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingMember ? 'Edit Data Anggota' : 'Tambah Anggota Baru'}
          </DialogTitle>
          <DialogDescription>
            Unggah foto potret dan isi nama lengkap anggota teater.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSave} className="space-y-4">
          <div className="flex flex-col items-center justify-center gap-2">
            <div className="relative w-28 h-36 rounded-lg overflow-hidden border border-dashed bg-muted/30 flex flex-col items-center justify-center cursor-pointer group hover:border-primary-border transition-colors">
              <input
                type="file"
                accept="image/png, image/jpeg, image/webp"
                onChange={onFileChange}
                aria-label="Unggah foto profil anggota"
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
              />
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-1.5 p-2 text-center">
                  <UploadCloud className="size-5 text-muted-foreground group-hover:text-primary-content transition-colors" />
                  <span className="text-micro text-muted-foreground group-hover:text-foreground">
                    Unggah Foto
                  </span>
                </div>
              )}
            </div>
            <span className="text-micro text-muted-foreground">
              Klik bingkai untuk memilih foto potret
            </span>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="anggota-name">Nama Lengkap</Label>
            <Input
              id="anggota-name"
              type="text"
              placeholder="Contoh: Manik Sukadana"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="anggota-position">Jabatan / Divisi</Label>
            <Input
              id="anggota-position"
              type="text"
              placeholder="Contoh: Aktor, Sutradara, Penata Musik"
              value={positionInput}
              onChange={(e) => setPositionInput(e.target.value)}
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving} className="cursor-pointer">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
