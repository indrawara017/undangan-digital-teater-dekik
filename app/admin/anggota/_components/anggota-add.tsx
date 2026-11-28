'use client';

import { Crop, Loader2, UploadCloud } from 'lucide-react';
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
import { RECOMMENDED_FORMAL_POSITIONS } from '@/lib/members';
import type { SquareCropFocus } from '@/lib/image-crop';
import { cn } from '@/lib/utils';
import type { CastMember } from './types';

interface AnggotaAddProps {
  isOpen: boolean;
  onClose: () => void;
  editingMember: CastMember | null;
  nameInput: string;
  setNameInput: (val: string) => void;
  generationInput: string;
  setGenerationInput: (val: string) => void;
  positionInput: string;
  setPositionInput: (val: string) => void;
  previewUrl: string | null;
  cropFocus: SquareCropFocus;
  setCropFocus: (val: SquareCropFocus) => void;
  hasNewFile: boolean;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}

const FOCUS_OPTIONS: Array<{ value: SquareCropFocus; label: string }> = [
  { value: 'start', label: 'Atas / Kiri' },
  { value: 'center', label: 'Tengah' },
  { value: 'end', label: 'Bawah / Kanan' },
];

export function AnggotaAdd({
  isOpen,
  onClose,
  editingMember,
  nameInput,
  setNameInput,
  generationInput,
  setGenerationInput,
  positionInput,
  setPositionInput,
  previewUrl,
  cropFocus,
  setCropFocus,
  hasNewFile,
  onFileChange,
  onSave,
  saving,
}: AnggotaAddProps) {
  const previewObjectPosition =
    cropFocus === 'start'
      ? 'object-left-top'
      : cropFocus === 'end'
      ? 'object-right-bottom'
      : 'object-center';

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader centered>
          <DialogTitle>
            {editingMember ? 'Edit Anggota' : 'Tambah Anggota'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="space-y-4">
            <div className="flex flex-col items-center gap-2">
              <Label htmlFor="anggota-avatar-input">Foto Avatar</Label>
              <div className="relative size-24 aspect-square overflow-hidden rounded-xl border border-dashed border-border bg-muted/30 flex items-center justify-center transition-colors hover:border-primary/60 group">
                <input
                  id="anggota-avatar-input"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={onFileChange}
                  aria-label="Unggah foto profil anggota 1 banding 1"
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview foto profil 1:1"
                    className={cn(
                      'h-full w-full object-cover transition-all',
                      hasNewFile ? previewObjectPosition : 'object-center',
                    )}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 p-2 text-center">
                    <UploadCloud className="size-5 text-muted-foreground transition-colors group-hover:text-foreground" />
                  </div>
                )}
              </div>

              <span className="text-xs text-muted-foreground text-center">
                Ketuk bingkai untuk unggah
              </span>

              {hasNewFile && previewUrl && (
                <div
                  className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5"
                  role="group"
                  aria-label="Fokus crop foto 1 banding 1"
                >
                  <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground mr-1">
                    <Crop className="size-3" />
                    Fokus:
                  </span>
                  {FOCUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setCropFocus(option.value)}
                      aria-pressed={cropFocus === option.value}
                      className={cn(
                        'rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors cursor-pointer',
                        cropFocus === option.value
                          ? 'border-primary bg-primary text-primary-foreground'
                          : 'border-border bg-background text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="anggota-name">Nama Lengkap</Label>
              <Input
                id="anggota-name"
                type="text"
                placeholder="Masukkan Nama Lengkap"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="anggota-generation">Keturunan ke-</Label>
              <Input
                id="anggota-generation"
                type="number"
                min={1}
                step={1}
                inputMode="numeric"
                placeholder="Contoh: 16"
                value={generationInput}
                onChange={(e) => setGenerationInput(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="anggota-position">Jabatan Struktural (Sebagai Apa)</Label>
              <Input
                id="anggota-position"
                list="anggota-position-options"
                type="text"
                placeholder="Pilih atau ketik jabatan (contoh: Ketua Umum)"
                value={positionInput}
                onChange={(e) => setPositionInput(e.target.value)}
              />
              <datalist id="anggota-position-options">
                {RECOMMENDED_FORMAL_POSITIONS.map((role) => (
                  <option key={role} value={role} />
                ))}
              </datalist>
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving} className="cursor-pointer">
              {saving && <Loader2 className="animate-spin" />}
              <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
