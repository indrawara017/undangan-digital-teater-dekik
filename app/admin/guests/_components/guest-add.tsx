'use client';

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
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader centered>
          <DialogTitle>
            {editingGuest ? 'Edit Tamu' : 'Tambah Tamu'}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSaveGuest}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="guest-name">Nama Lengkap</Label>
              <Input
                id="guest-name"
                type="text"
                placeholder="Masukkan nama lengkap"
                value={guestForm.name}
                onChange={(e) => setGuestForm({ ...guestForm, name: e.target.value })}
                aria-invalid={Boolean(formErrors.name)}
              />
              {formErrors.name && (
                <p className="text-xs text-destructive">{formErrors.name}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="guest-wa">No. WhatsApp</Label>
              <Input
                id="guest-wa"
                type="text"
                placeholder="Contoh: 081234567890"
                value={guestForm.whatsapp}
                onChange={(e) =>
                  setGuestForm({ ...guestForm, whatsapp: e.target.value })
                }
                aria-invalid={Boolean(formErrors.whatsapp)}
              />
              {formErrors.whatsapp && (
                <p className="text-xs text-destructive">{formErrors.whatsapp}</p>
              )}
            </div>

            <div
              className={`grid grid-cols-1 gap-4 ${
                guestForm.category === 'Alumni' ? 'sm:grid-cols-2' : ''
              }`}
            >
              <div className="space-y-1.5">
                <Label htmlFor="guest-category">Kategori Tamu</Label>
                <Select
                  value={guestForm.category || undefined}
                  onValueChange={(val) =>
                    setGuestForm({ ...guestForm, category: val })
                  }
                >
                  <SelectTrigger
                    id="guest-category"
                    className="w-full"
                    aria-invalid={Boolean(formErrors.category)}
                  >
                    <SelectValue placeholder="Pilih kategori..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="Alumni">Alumni</SelectItem>
                      <SelectItem value="Teater">Teater</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {formErrors.category && (
                  <p className="text-xs text-destructive">{formErrors.category}</p>
                )}
              </div>

              {guestForm.category === 'Alumni' && (
                <div className="space-y-1.5">
                  <Label htmlFor="guest-gender">Gender</Label>
                  <Select
                    value={guestForm.gender}
                    onValueChange={(val) =>
                      setGuestForm({ ...guestForm, gender: val })
                    }
                  >
                    <SelectTrigger id="guest-gender" className="w-full">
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
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" className="cursor-pointer">
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
