'use client';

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { GuestItem } from '@/lib/types';

export interface GuestFormState {
  name: string;
  whatsapp: string;
  category: string;
  gender: string;
}

export interface GuestFormErrors {
  name?: string;
  whatsapp?: string;
  category?: string;
}

interface GuestAddProps {
  isOpen: boolean;
  onClose: () => void;
  guestForm: GuestFormState;
  setGuestForm: (val: GuestFormState) => void;
  formErrors: GuestFormErrors;
  handleSaveGuest: (e: React.FormEvent) => void;
  editingGuest: GuestItem | null;
}

export function GuestAdd({
  isOpen,
  onClose,
  guestForm,
  setGuestForm,
  formErrors,
  handleSaveGuest,
  editingGuest,
}: GuestAddProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editingGuest ? 'Edit Data Tamu' : 'Tambah Tamu Baru'}
          </DialogTitle>
          <DialogDescription>
            Masukkan nama lengkap, nomor WhatsApp aktif, dan kategori tamu VIP.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSaveGuest} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="guest-name">Nama Lengkap</Label>
            <Input
              id="guest-name"
              type="text"
              placeholder="Masukkan Nama Lengkap"
              value={guestForm.name}
              onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
              aria-invalid={Boolean(formErrors.name)}
            />
            {formErrors.name && (
              <p className="text-xs text-danger">{formErrors.name}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="guest-wa">No. WhatsApp</Label>
            <Input
              id="guest-wa"
              type="text"
              placeholder="Contoh: 081234567890"
              value={guestForm.whatsapp}
              onChange={(e) => setGuestForm({ ...guestForm, whatsapp: e.target.value })}
              aria-invalid={Boolean(formErrors.whatsapp)}
            />
            {formErrors.whatsapp && (
              <p className="text-xs text-danger">{formErrors.whatsapp}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Kategori Tamu</Label>
            <Select
              value={guestForm.category || undefined}
              onValueChange={(val) => setGuestForm({ ...guestForm, category: val })}
            >
              <SelectTrigger
                className="w-full"
                aria-invalid={Boolean(formErrors.category)}
              >
                <SelectValue placeholder="Pilih kategori tamu..." />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  <SelectItem value="Alumni">Alumni</SelectItem>
                  <SelectItem value="Teater">Teater</SelectItem>
                </SelectGroup>
              </SelectContent>
            </Select>
            {formErrors.category && (
              <p className="text-xs text-danger">{formErrors.category}</p>
            )}
          </div>

          {guestForm.category === 'Alumni' && (
            <div className="space-y-1.5">
              <Label>Gender</Label>
              <Select
                value={guestForm.gender}
                onValueChange={(val) => setGuestForm({ ...guestForm, gender: val })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="Laki-laki">Laki-laki</SelectItem>
                    <SelectItem value="Perempuan">Perempuan</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          )}

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" className="cursor-pointer">
              {editingGuest ? 'Simpan Perubahan' : 'Tambah Tamu'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
