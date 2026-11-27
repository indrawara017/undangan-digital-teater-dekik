'use client';

import { useState, useRef } from 'react';
import { Plus, X, Image as ImageIcon, Loader2, Upload, Sparkles, Save } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { getMerchandiseImageUrl, getGlobalAssetUrl } from '@/lib/assets';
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

const COMMON_SIZES = ['S', 'M', 'L', 'XL', 'XXL', 'All Size'];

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
        'Gagal mengunggah foto: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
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

  const handleToggleSize = (size: string) => {
    setForm((prev) => {
      const current = prev.variants || [];
      if (current.includes(size)) {
        return { ...prev, variants: current.filter((s) => s !== size) };
      }
      return { ...prev, variants: [...current, size] };
    });
  };

  const handleAddCustomVariant = (e: React.KeyboardEvent | React.MouseEvent) => {
    if ('key' in e && e.key !== 'Enter') return;
    e.preventDefault();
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
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Merchandise' : 'Tambah Merchandise Baru'}
          </DialogTitle>
          <DialogDescription>
            Isi rincian produk, harga, stok, galeri foto, dan pilihan varian.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSave} className="space-y-4">
          <div className="rounded-lg border bg-muted/25 p-4 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="text-xs font-semibold text-foreground">Foto Merchandise</h4>
                <p className="text-micro text-muted-foreground mt-0.5">
                  Unggah beberapa foto. Foto pertama menjadi gambar utama katalog.
                </p>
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
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                className="cursor-pointer"
              >
                <Upload />
                <span>Unggah Foto</span>
              </Button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {(form.image_urls || []).map((image, index) => (
                <div
                  key={image}
                  className="relative aspect-square rounded-lg overflow-hidden border"
                >
                  <img
                    src={getMerchandiseImageUrl(image)}
                    alt={`Foto ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {index === 0 && (
                    <span className="absolute left-1 bottom-1 bg-background/90 px-1.5 py-0.5 rounded text-nano text-primary-content font-medium">
                      Utama
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(image)}
                    aria-label={`Hapus foto ${index + 1}`}
                    className="absolute right-1 top-1 p-1 bg-background/90 rounded text-foreground hover:text-danger cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploadingImage}
                aria-label="Tambah foto produk"
                className="aspect-square rounded-lg border border-dashed text-muted-foreground hover:text-foreground hover:border-primary-border grid place-items-center transition-colors cursor-pointer"
              >
                {uploadingImage ? (
                  <Loader2 className="size-5 animate-spin" />
                ) : (
                  <ImageIcon className="size-5" />
                )}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="merch-name">
              Nama Produk Merchandise <span className="text-danger">*</span>
            </Label>
            <Input
              id="merch-name"
              type="text"
              required
              placeholder="Contoh: Kaos Resmi Pementasan Sandyakala"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label>Kategori Produk</Label>
              <Select
                value={form.category}
                onValueChange={(val) => setForm({ ...form, category: val })}
              >
                <SelectTrigger className="w-full">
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
              <Label>Terkait Pementasan (Opsional)</Label>
              <Select
                value={form.event_id || '__general__'}
                onValueChange={(val) =>
                  setForm({ ...form, event_id: val === '__general__' ? null : val })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih pementasan..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="__general__">Merchandise Teater Dekik</SelectItem>
                    {events.map((ev) => (
                      <SelectItem key={ev.id} value={ev.id}>
                        {ev.title}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="merch-price">
                Harga (IDR) <span className="text-danger">*</span>
              </Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground font-mono z-10">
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
              <Label htmlFor="merch-stock">
                Ketersediaan Stok (pcs) <span className="text-danger">*</span>
              </Label>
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
            <Label>Pilihan Varian / Ukuran (Opsional)</Label>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-micro text-muted-foreground mr-1">Ukuran Standar:</span>
              {COMMON_SIZES.map((sz) => {
                const isSelected = (form.variants || []).includes(sz);
                return (
                  <Button
                    key={sz}
                    type="button"
                    size="xs"
                    variant={isSelected ? 'default' : 'outline'}
                    onClick={() => handleToggleSize(sz)}
                    className="cursor-pointer"
                  >
                    {sz}
                  </Button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-lg border bg-muted/20 min-h-[42px]">
              {(form.variants || []).map((v) => (
                <span
                  key={v}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-muted text-foreground text-micro border"
                >
                  <span>{v}</span>
                  <button
                    type="button"
                    onClick={() => handleRemoveVariant(v)}
                    aria-label={`Hapus varian ${v}`}
                    className="text-muted-foreground hover:text-danger p-0.5 cursor-pointer"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}

              <div className="flex items-center gap-1 flex-1 min-w-[130px]">
                <input
                  type="text"
                  placeholder="Tambah varian kustom..."
                  value={customVariant}
                  onChange={(e) => setCustomVariant(e.target.value)}
                  onKeyDown={handleAddCustomVariant}
                  className="w-full bg-transparent border-none text-xs text-foreground placeholder:text-muted-foreground focus:outline-none px-1"
                />
                {customVariant && (
                  <button
                    type="button"
                    onClick={handleAddCustomVariant}
                    aria-label="Tambahkan varian"
                    className="text-success hover:opacity-80 p-1 cursor-pointer"
                  >
                    <Plus className="size-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="merch-description">Deskripsi &amp; Spesifikasi Produk</Label>
            <Textarea
              id="merch-description"
              rows={3}
              placeholder="Bahan Cotton Combed 24s, sablon discharge berkualitas tinggi, nyaman dipakai harian..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="min-h-[84px] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 p-3">
              <Label htmlFor="merch-active-switch" className="text-xs font-medium cursor-pointer">
                Aktif Dijual (Katalog)
              </Label>
              <Switch
                id="merch-active-switch"
                checked={form.is_active}
                onCheckedChange={(checked) => setForm({ ...form, is_active: checked })}
              />
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 p-3">
              <Label htmlFor="merch-featured-switch" className="text-xs font-medium flex items-center gap-1.5 cursor-pointer">
                <Sparkles className="size-3.5 text-primary-content" />
                <span>Produk Unggulan</span>
              </Label>
              <Switch
                id="merch-featured-switch"
                checked={form.is_featured}
                onCheckedChange={(checked) => setForm({ ...form, is_featured: checked })}
              />
            </div>
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer">
              Batal
            </Button>
            <Button
              type="submit"
              disabled={saving || uploadingImage}
              className="cursor-pointer"
            >
              {saving ? <Loader2 className="animate-spin" /> : <Save />}
              <span>
                {saving
                  ? 'Menyimpan...'
                  : isEditing
                  ? 'Simpan Perubahan'
                  : 'Tambah Produk'}
              </span>
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
