'use client';

import { useState, useRef } from 'react';
import { Plus, X, Loader2, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { getMerchandiseImageUrl, getGlobalAssetUrl } from '@/lib/assets';
import { Badge } from '@/components/ui/badge';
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
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import type { EventItem } from '@/lib/types';

export interface MerchandiseItem {
  id?: string;
  name: string;
  slug?: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image_url: string;
  image_urls?: string[];
  variants: string[];
  event_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order?: number;
  events?: {
    id: string;
    title: string;
  };
}

interface MerchandiseModalProps {
  isOpen: boolean;
  onClose: () => void;
  form: MerchandiseItem;
  setForm: React.Dispatch<React.SetStateAction<MerchandiseItem>>;
  isEditing: boolean;
  onSave: (e: React.FormEvent) => void;
  saving: boolean;
  events: EventItem[];
}

const VARIANT_SUGGESTIONS = ['S', 'M', 'L', 'XL', 'XXL', 'All Size'];

const CATEGORY_OPTIONS = [
  { value: 'Kaos & Pakaian', label: 'Kaos & Pakaian' },
  { value: 'Totebag & Tas', label: 'Totebag & Tas' },
  { value: 'Buku & Naskah', label: 'Buku & Naskah' },
  { value: 'Aksesoris & Pin', label: 'Aksesoris & Pin' },
  { value: 'Paket Bundling', label: 'Paket Bundling' },
  { value: 'Umum', label: 'Umum / Lainnya' },
];

export function MerchandiseModal({
  isOpen,
  onClose,
  form,
  setForm,
  isEditing,
  onSave,
  saving,
  events,
}: MerchandiseModalProps) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const [customVariant, setCustomVariant] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const fileName = `merch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
      const path = `merchandise/${fileName}`;

      const { error: uploadErr } = await supabase.storage
        .from('assets')
        .upload(path, file, { upsert: true });

      if (uploadErr) throw uploadErr;

      const fullUrl = getGlobalAssetUrl(path);
      setForm((prev) => {
        const imageUrls = [...(prev.image_urls || []), fullUrl];
        return { ...prev, image_url: imageUrls[0], image_urls: imageUrls };
      });
    } catch (err: unknown) {
      toast.error(
        'Gagal mengunggah foto: ' + (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = (image: string) => {
    setForm((prev) => {
      const imageUrls = (prev.image_urls || []).filter((item) => item !== image);
      return { ...prev, image_url: imageUrls[0] || '', image_urls: imageUrls };
    });
  };

  const handleAddCustomVariant = (e?: React.KeyboardEvent | React.MouseEvent) => {
    if (e && 'key' in e && e.key !== 'Enter') return;
    e?.preventDefault();
    const val = customVariant.trim();
    if (!val) return;
    if (!(form.variants || []).includes(val)) {
      setForm((prev) => ({ ...prev, variants: [...(prev.variants || []), val] }));
    }
    setCustomVariant('');
  };

  const handleRemoveVariant = (variantToRemove: string) => {
    setForm((prev) => ({
      ...prev,
      variants: (prev.variants || []).filter((v) => v !== variantToRemove),
    }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader centered>
          <DialogTitle>
            {isEditing ? 'Edit Merchandise' : 'Tambah Merchandise'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label>Galeri Foto</Label>
                <span className="text-xs text-muted-foreground">
                  Foto pertama menjadi sampul
                </span>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  for (const file of files) await handleImageUpload(file);
                  e.target.value = '';
                }}
              />

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2.5">
                {(form.image_urls || []).map((image, index) => (
                  <div
                    key={image}
                    className="relative aspect-square overflow-hidden rounded-lg border bg-muted/20"
                  >
                    <img
                      src={getMerchandiseImageUrl(image)}
                      alt={`Foto ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {index === 0 && (
                      <Badge
                        variant="secondary"
                        className="absolute bottom-1 left-1 h-4 px-1.5 text-[10px]"
                      >
                        Utama
                      </Badge>
                    )}
                    <Button
                      type="button"
                      variant="secondary"
                      size="icon-xs"
                      onClick={() => removeImage(image)}
                      aria-label={`Hapus foto ${index + 1}`}
                      className="absolute top-1 right-1 cursor-pointer shadow-xs"
                    >
                      <X />
                    </Button>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingImage}
                  aria-label="Tambah foto produk"
                  className="aspect-square rounded-lg border border-dashed border-border bg-muted/20 text-muted-foreground hover:border-primary/60 hover:text-foreground flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  {uploadingImage ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <>
                      <Plus className="size-4" />
                      <span className="text-[11px]">Foto</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="merch-name">Nama Produk</Label>
              <Input
                id="merch-name"
                type="text"
                required
                placeholder="Contoh: Kaos Resmi Sandyakala"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="merch-category">Kategori</Label>
                <Select
                  value={form.category}
                  onValueChange={(val) => setForm({ ...form, category: val })}
                >
                  <SelectTrigger id="merch-category" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {CATEGORY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="merch-event">Pementasan Terkait</Label>
                <Select
                  value={form.event_id || '__general__'}
                  onValueChange={(val) =>
                    setForm({ ...form, event_id: val === '__general__' ? null : val })
                  }
                >
                  <SelectTrigger id="merch-event" className="w-full">
                    <SelectValue placeholder="Pilih pementasan..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="__general__">Merchandise Umum</SelectItem>
                      {events.map((ev) => (
                        <SelectItem key={ev.id} value={ev.id}>
                          {ev.title}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="merch-price">Harga (IDR)</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono">
                    Rp
                  </span>
                  <Input
                    id="merch-price"
                    type="number"
                    min="0"
                    step="1000"
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: parseInt(e.target.value, 10) || 0 })
                    }
                    className="pl-9 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="merch-stock">Stok (pcs)</Label>
                <Input
                  id="merch-stock"
                  type="number"
                  min="0"
                  required
                  value={form.stock}
                  onChange={(e) =>
                    setForm({ ...form, stock: parseInt(e.target.value, 10) || 0 })
                  }
                  className="font-mono"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="merch-variant-input">Varian / Ukuran</Label>

              <div className="flex items-center gap-2">
                <Input
                  id="merch-variant-input"
                  list="merch-variant-options"
                  type="text"
                  placeholder="Tambah varian kustom..."
                  value={customVariant}
                  onChange={(e) => setCustomVariant(e.target.value)}
                  onKeyDown={handleAddCustomVariant}
                />
                <datalist id="merch-variant-options">
                  {VARIANT_SUGGESTIONS.map((sz) => (
                    <option key={sz} value={sz} />
                  ))}
                </datalist>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleAddCustomVariant()}
                  disabled={!customVariant.trim()}
                  aria-label="Tambahkan varian"
                  className="cursor-pointer shrink-0"
                >
                  <Plus />
                  <span>Tambah</span>
                </Button>
              </div>

              {(form.variants || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {(form.variants || []).map((v) => (
                    <Badge key={v} variant="secondary" className="gap-1 pr-1">
                      <span>{v}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveVariant(v)}
                        aria-label={`Hapus varian ${v}`}
                        className="rounded-full p-0.5 text-muted-foreground hover:text-destructive cursor-pointer"
                      >
                        <X className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="merch-description">Deskripsi Produk</Label>
              <Textarea
                id="merch-description"
                rows={3}
                placeholder="Bahan Cotton Combed 24s, sablon berkualitas tinggi..."
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="min-h-[80px] resize-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3.5 py-2.5">
                <Label
                  htmlFor="merch-active-switch"
                  className="text-xs font-medium cursor-pointer"
                >
                  Tampil di Katalog
                </Label>
                <Switch
                  id="merch-active-switch"
                  checked={form.is_active}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_active: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3.5 py-2.5">
                <Label
                  htmlFor="merch-featured-switch"
                  className="flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                >
                  <Sparkles className="size-3.5 text-muted-foreground" />
                  <span>Produk Unggulan</span>
                </Label>
                <Switch
                  id="merch-featured-switch"
                  checked={form.is_featured}
                  onCheckedChange={(checked) =>
                    setForm({ ...form, is_featured: checked })
                  }
                />
              </div>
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
            <Button
              type="submit"
              disabled={saving || uploadingImage}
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
