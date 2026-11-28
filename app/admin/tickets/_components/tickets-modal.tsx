'use client';

import { Loader2 } from 'lucide-react';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';

export interface TicketTierForm {
  id?: string;
  name: string;
  price: number;
  quota: number;
  available_quota: number;
  max_per_order: number;
  description: string;
  is_active: boolean;
  sort_order: number;
}

interface TicketsModalProps {
  isOpen: boolean;
  onClose: () => void;
  form: TicketTierForm;
  setForm: (form: TicketTierForm) => void;
  isEditing: boolean;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
}

export function TicketsModal({
  isOpen,
  onClose,
  form,
  setForm,
  isEditing,
  onSave,
  saving,
}: TicketsModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader centered>
          <DialogTitle>
            {isEditing ? 'Edit Kategori Tiket' : 'Tambah Kategori Tiket'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="tier-name">Nama Kategori Tiket</Label>
                <Input
                  id="tier-name"
                  type="text"
                  placeholder="Contoh: Presale 1, Reguler, VIP"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tier-price">Harga Tiket (IDR)</Label>
                <Input
                  id="tier-price"
                  type="number"
                  min="0"
                  step="1000"
                  placeholder="0 untuk gratis"
                  value={form.price}
                  onChange={(e) =>
                    setForm({ ...form, price: parseInt(e.target.value, 10) || 0 })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tier-max">Maks. Tiket / Checkout</Label>
                <Input
                  id="tier-max"
                  type="number"
                  min="1"
                  max="50"
                  value={form.max_per_order}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      max_per_order: parseInt(e.target.value, 10) || 1,
                    })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tier-quota">Total Kuota</Label>
                <Input
                  id="tier-quota"
                  type="number"
                  min="0"
                  placeholder="Jumlah kursi"
                  value={form.quota}
                  onChange={(e) => {
                    const q = parseInt(e.target.value, 10) || 0;
                    setForm({
                      ...form,
                      quota: q,
                      available_quota: isEditing ? form.available_quota : q,
                    });
                  }}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="tier-available">Sisa Kuota</Label>
                <Input
                  id="tier-available"
                  type="number"
                  min="0"
                  max={form.quota}
                  value={form.available_quota}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      available_quota: parseInt(e.target.value, 10) || 0,
                    })
                  }
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="tier-description">Deskripsi &amp; Benefit</Label>
              <Textarea
                id="tier-description"
                rows={2}
                placeholder="Contoh: Duduk di zona tengah, termasuk program book..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="min-h-[76px] resize-none"
              />
            </div>

            <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/30 px-3.5 py-2.5">
              <Label htmlFor="tier-active-switch" className="text-xs font-medium cursor-pointer">
                Buka Penjualan Tiket
              </Label>
              <Switch
                id="tier-active-switch"
                checked={form.is_active}
                onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
              />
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
