'use client';

import { useState, useRef } from 'react';
import { Image as ImageIcon, Link2, Loader2, Plus, Sparkles, Star, Trash2, Upload, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { getMerchandiseImageUrl, getGlobalAssetUrl } from '@/lib/assets';
import { UPLOAD_LIMITS } from '@/lib/config/limits';
import { cropImageToSquare } from '@/lib/image-crop';
import { AdminFormModal, ImageCropperDialog } from '@/app/admin/_components';
import {
  DEFAULT_MERCH_CATEGORIES,
  VARIANT_GROUP_PRESETS,
  getSuggestionsForVariantGroup,
  normalizeMerchandiseVariants,
  resolveColorSwatch,
  resolveMerchandiseCategories,
  type MerchandiseVariantGroup,
} from '@/lib/merchandise';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
import type { EventItem, MerchandiseVariant } from '@/lib/types';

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
  variants: Array<string | MerchandiseVariant>;
  event_id: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order?: number;
  created_at?: string;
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
  availableCategories?: string[];
}

export function MerchandiseModal({
  isOpen,
  onClose,
  form,
  setForm,
  isEditing,
  onSave,
  saving,
  events,
  availableCategories = [],
}: MerchandiseModalProps) {
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingVariantPhoto, setUploadingVariantPhoto] = useState(false);
  const [addingCategory, setAddingCategory] = useState(false);
  const [mobileStep, setMobileStep] = useState<'info' | 'photos' | 'variants'>('info');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [optionDrafts, setOptionDrafts] = useState<Record<number, string>>({});
  const [activePhotoTarget, setActivePhotoTarget] = useState<{
    groupIndex: number;
    option: string;
  } | null>(null);
  const [variantUrlDraft, setVariantUrlDraft] = useState('');
  const [pendingCropMerch, setPendingCropMerch] = useState<{
    file: File;
    mode: 'gallery' | 'variant';
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const variantFileInputRef = useRef<HTMLInputElement>(null);

  const categoryOptions = resolveMerchandiseCategories(
    [
      ...availableCategories.map((c) => ({ category: c })),
      { category: form.category },
    ],
    { includeDefaults: true },
  );

  const variantGroups = normalizeMerchandiseVariants(form.variants, {
    keepEmpty: true,
  });

  const updateVariantGroups = (nextGroups: MerchandiseVariantGroup[]) => {
    setForm((prev) => ({
      ...prev,
      variants: nextGroups,
    }));
  };

  const uploadMerchandiseFile = async (
    file: File,
    alreadyProcessed = false,
  ): Promise<string | null> => {
    let uploadBody: File | Blob = file;
    let ext = file.name.split('.').pop() || 'webp';
    let contentType: string | undefined = file.type || undefined;

    if (!alreadyProcessed) {
      try {
        const cropped = await cropImageToSquare(file, {
          size: UPLOAD_LIMITS.productMaxDimension,
          focus: 'center',
          quality: 0.9,
        });
        uploadBody = cropped.blob;
        ext = cropped.extension;
        contentType = cropped.contentType;
      } catch (err) {
        console.warn('Merchandise 1:1 crop fallback:', err);
      }
    }

    const fileName = `merch-${Date.now()}-${Math.random().toString(36).substring(2, 7)}.${ext}`;
    const path = `merchandise/${fileName}`;

    const { error: uploadErr } = await supabase.storage
      .from('assets')
      .upload(path, uploadBody, { upsert: true, contentType });

    if (uploadErr) throw uploadErr;
    return getGlobalAssetUrl(path);
  };

  const handleImageUpload = async (file: File, alreadyProcessed = false) => {
    setUploadingImage(true);
    try {
      const fullUrl = await uploadMerchandiseFile(file, alreadyProcessed);
      if (!fullUrl) return;
      setForm((prev) => {
        const imageUrls = [...(prev.image_urls || []), fullUrl];
        return { ...prev, image_url: imageUrls[0], image_urls: imageUrls };
      });
    } catch (err: unknown) {
      toast.error(
        'Gagal mengunggah foto: ' + (err instanceof Error ? err.message : 'Coba lagi'),
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const setOptionImage = (groupIndex: number, option: string, imageUrl: string | null) => {
    updateVariantGroups(
      variantGroups.map((group, idx) => {
        if (idx !== groupIndex) return group;
        const nextImages = { ...(group.optionImages || {}) };
        if (imageUrl && imageUrl.trim()) {
          nextImages[option] = imageUrl.trim();
        } else {
          delete nextImages[option];
        }
        return {
          ...group,
          ...(Object.keys(nextImages).length > 0
            ? { optionImages: nextImages }
            : { optionImages: undefined }),
        };
      }),
    );
  };

  const handleVariantPhotoUpload = async (file: File, alreadyProcessed = false) => {
    if (!activePhotoTarget) return;
    setUploadingVariantPhoto(true);
    try {
      const fullUrl = await uploadMerchandiseFile(file, alreadyProcessed);
      if (!fullUrl) return;
      setForm((prev) => {
        const existingGallery = prev.image_urls || [];
        const nextGallery = existingGallery.includes(fullUrl)
          ? existingGallery
          : [...existingGallery, fullUrl];
        const nextGroups = normalizeMerchandiseVariants(prev.variants, {
          keepEmpty: true,
        }).map((group, idx) => {
          if (idx !== activePhotoTarget.groupIndex) return group;
          return {
            ...group,
            optionImages: {
              ...(group.optionImages || {}),
              [activePhotoTarget.option]: fullUrl,
            },
          };
        });
        return {
          ...prev,
          image_url: nextGallery[0] || prev.image_url,
          image_urls: nextGallery,
          variants: nextGroups,
        };
      });
      setVariantUrlDraft(fullUrl);
    } catch (err: unknown) {
      toast.error(
        'Gagal mengunggah foto varian: ' +
          (err instanceof Error ? err.message : 'Coba lagi'),
      );
    } finally {
      setUploadingVariantPhoto(false);
    }
  };

  const removeImage = (image: string) => {
    setForm((prev) => {
      const imageUrls = (prev.image_urls || []).filter((item) => item !== image);
      return { ...prev, image_url: imageUrls[0] || '', image_urls: imageUrls };
    });
  };

  const setAsCoverImage = (image: string) => {
    setForm((prev) => {
      const rest = (prev.image_urls || []).filter((item) => item !== image);
      const imageUrls = [image, ...rest];
      return { ...prev, image_url: image, image_urls: imageUrls };
    });
  };

  const handleApplyNewCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    setForm((prev) => ({ ...prev, category: trimmed }));
    setNewCategoryName('');
    setAddingCategory(false);
  };

  const handleAddVariantGroup = (presetName: string) => {
    const existingNames = new Set(variantGroups.map((g) => g.name.toLowerCase()));
    let nextName = presetName;
    if (existingNames.has(nextName.toLowerCase())) {
      let counter = 2;
      while (existingNames.has(`${presetName} ${counter}`.toLowerCase())) {
        counter += 1;
      }
      nextName = `${presetName} ${counter}`;
    }
    updateVariantGroups([...variantGroups, { name: nextName, options: [] }]);
  };

  const handleRenameGroup = (groupIndex: number, name: string) => {
    updateVariantGroups(
      variantGroups.map((group, idx) =>
        idx === groupIndex ? { ...group, name } : group,
      ),
    );
  };

  const handleRemoveGroup = (groupIndex: number) => {
    updateVariantGroups(variantGroups.filter((_, idx) => idx !== groupIndex));
    setOptionDrafts((prev) => {
      const next: Record<number, string> = {};
      Object.entries(prev).forEach(([key, val]) => {
        const numericKey = Number(key);
        if (numericKey < groupIndex) next[numericKey] = val;
        if (numericKey > groupIndex) next[numericKey - 1] = val;
      });
      return next;
    });
  };

  const handleAddOption = (groupIndex: number, rawOption?: string) => {
    const val = (rawOption ?? optionDrafts[groupIndex] ?? '').trim();
    if (!val) return;
    const target = variantGroups[groupIndex];
    if (!target) return;

    const alreadyExists = target.options.some(
      (opt) => opt.toLowerCase() === val.toLowerCase(),
    );
    if (!alreadyExists) {
      updateVariantGroups(
        variantGroups.map((group, idx) =>
          idx === groupIndex
            ? { ...group, options: [...group.options, val] }
            : group,
        ),
      );
    }

    if (rawOption === undefined) {
      setOptionDrafts((prev) => ({ ...prev, [groupIndex]: '' }));
    }
  };

  const handleRemoveOption = (groupIndex: number, optionToRemove: string) => {
    if (
      activePhotoTarget?.groupIndex === groupIndex &&
      activePhotoTarget?.option === optionToRemove
    ) {
      setActivePhotoTarget(null);
      setVariantUrlDraft('');
    }
    updateVariantGroups(
      variantGroups.map((group, idx) => {
        if (idx !== groupIndex) return group;
        const nextImages = { ...(group.optionImages || {}) };
        delete nextImages[optionToRemove];
        return {
          ...group,
          options: group.options.filter((opt) => opt !== optionToRemove),
          ...(Object.keys(nextImages).length > 0
            ? { optionImages: nextImages }
            : { optionImages: undefined }),
        };
      }),
    );
  };

  return (
    <>
      <AdminFormModal
        open={isOpen}
        onClose={onClose}
        title={isEditing ? 'Edit Merchandise' : 'Tambah Merchandise'}
        onSubmit={onSave}
        saving={saving}
        submitDisabled={uploadingImage || uploadingVariantPhoto}
        contentClassName="sm:max-w-4xl lg:max-w-5xl"
        bodyClassName="space-y-0 grid grid-cols-1 lg:grid-cols-[210px_minmax(0,1fr)_320px] gap-5 items-start"
      >
            {/* Mobile & Tablet Step Switcher (< lg) */}
            <div
              role="group"
              aria-label="Langkah pengisian merchandise"
              className="grid grid-cols-3 gap-1.5 rounded-lg border bg-muted/40 p-1 lg:hidden"
            >
              {(
                [
                  { id: 'info', label: '1. Info' },
                  { id: 'photos', label: '2. Foto' },
                  { id: 'variants', label: '3. Varian' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={mobileStep === tab.id}
                  onClick={() => setMobileStep(tab.id)}
                  className={`min-h-10 rounded-md px-2 text-xs font-medium transition-colors cursor-pointer ${
                    mobileStep === tab.id
                      ? 'bg-background text-foreground shadow-xs border border-border'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Left Column: Product Photos */}
            <div className={`space-y-2 ${mobileStep === 'photos' ? 'block' : 'hidden lg:block'}`}>
              <Label>Foto Produk</Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={async (e) => {
                  const files = Array.from(e.target.files || []);
                  e.target.value = '';
                  if (files.length === 1) {
                    setPendingCropMerch({ file: files[0], mode: 'gallery' });
                    return;
                  }
                  for (const file of files) await handleImageUpload(file);
                }}
              />

              <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-2 gap-2">
                {(form.image_urls || []).map((image, index) => (
                  <div
                    key={image}
                    className="relative aspect-square overflow-hidden rounded-lg border bg-muted/20 group"
                  >
                    <img
                      src={getMerchandiseImageUrl(image)}
                      alt={`Foto ${index + 1}`}
                      className="h-full w-full object-cover"
                    />
                    {index === 0 ? (
                      <Badge
                        variant="secondary"
                        className="absolute bottom-1 left-1 h-4 px-1.5 text-[10px]"
                      >
                        Utama
                      </Badge>
                    ) : (
                      <Button
                        type="button"
                        variant="secondary"
                        size="icon-xs"
                        onClick={() => setAsCoverImage(image)}
                        aria-label={`Jadikan foto ${index + 1} sampul`}
                        title="Jadikan sampul"
                        className="absolute bottom-1 left-1 cursor-pointer shadow-xs"
                      >
                        <Star className="size-3" />
                      </Button>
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

            {/* Middle Column: Core Product Inputs */}
            <div className={`space-y-3.5 min-w-0 ${mobileStep === 'info' ? 'block' : 'hidden lg:block'}`}>
              <div className="space-y-1.5">
                <Label htmlFor="merch-name">Nama Produk</Label>
                <Input
                  id="merch-name"
                  type="text"
                  required
                  placeholder="Nama produk"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <Label htmlFor="merch-category">Kategori</Label>
                  {!addingCategory && (
                    <button
                      type="button"
                      onClick={() => setAddingCategory(true)}
                      className="text-[11px] font-medium text-primary-content hover:underline cursor-pointer"
                    >
                      + Kategori Baru
                    </button>
                  )}
                </div>

                {addingCategory ? (
                  <div className="flex items-center gap-1.5">
                    <Input
                      aria-label="Nama kategori baru"
                      type="text"
                      placeholder="Mis. Stiker, Poster..."
                      value={newCategoryName}
                      onChange={(e) => setNewCategoryName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyNewCategory();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={handleApplyNewCategory}
                      disabled={!newCategoryName.trim()}
                      className="cursor-pointer shrink-0"
                    >
                      Pakai
                    </Button>
                    <Button
                      type="button"
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Batal tambah kategori"
                      onClick={() => {
                        setAddingCategory(false);
                        setNewCategoryName('');
                      }}
                      className="cursor-pointer shrink-0"
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={form.category || DEFAULT_MERCH_CATEGORIES[5]}
                    onValueChange={(val) => {
                      if (val === '__new_category__') {
                        setAddingCategory(true);
                        return;
                      }
                      setForm({ ...form, category: val });
                    }}
                  >
                    <SelectTrigger id="merch-category" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {categoryOptions.map((cat) => (
                          <SelectItem key={cat} value={cat}>
                            {cat}
                          </SelectItem>
                        ))}
                        <SelectItem value="__new_category__">
                          + Tambah Kategori Baru...
                        </SelectItem>
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                )}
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

              </div>

              <div className="grid grid-cols-1 sm:grid-cols-[1.4fr_1fr_1fr] gap-2.5">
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

                <div className="space-y-1.5">
                  <Label htmlFor="merch-sort-order">Urutan</Label>
                  <Input
                    id="merch-sort-order"
                    type="number"
                    min="0"
                    value={form.sort_order ?? 0}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sort_order: Math.max(0, parseInt(e.target.value, 10) || 0),
                      })
                    }
                    className="font-mono"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="merch-description">Deskripsi</Label>
                <Textarea
                  id="merch-description"
                  rows={3}
                  placeholder="Deskripsi produk..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="min-h-[80px] resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3 py-2">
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

                <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/25 px-3 py-2">
                  <Label
                    htmlFor="merch-featured-switch"
                    className="flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  >
                    <Sparkles className="size-3.5 text-primary" />
                    <span>Produk Terbaik</span>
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
            </div>

            {/* Right Column: Variants */}
            <div className={`space-y-3 min-w-0 lg:border-l lg:border-border/60 lg:pl-5 ${mobileStep === 'variants' ? 'block' : 'hidden lg:block'}`}>
              <div className="space-y-2">
                <Label>Varian</Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {VARIANT_GROUP_PRESETS.map((preset) => (
                    <Button
                      key={preset.name}
                      type="button"
                      size="xs"
                      variant="outline"
                      onClick={() => handleAddVariantGroup(preset.name)}
                      className="h-7 px-2 text-[11px] cursor-pointer justify-center"
                    >
                      <Plus className="size-3" />
                      <span>{preset.name}</span>
                    </Button>
                  ))}
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    onClick={() => handleAddVariantGroup('Varian')}
                    className="h-7 px-2 text-[11px] cursor-pointer justify-center"
                  >
                    <Plus className="size-3" />
                    <span>Kustom</span>
                  </Button>
                </div>
              </div>

              {variantGroups.length > 0 && (
                <div className="space-y-2.5">
                  {variantGroups.map((group, groupIndex) => {
                    const suggestions = getSuggestionsForVariantGroup(group.name).filter(
                      (s) => !group.options.some((o) => o.toLowerCase() === s.toLowerCase()),
                    );
                    return (
                      <div
                        key={`variant-group-${groupIndex}`}
                        className="rounded-xl border border-border/70 bg-muted/15 p-3 space-y-2.5"
                      >
                        <div className="flex items-center gap-1.5">
                          <Input
                            aria-label={`Nama grup varian ${groupIndex + 1}`}
                            type="text"
                            placeholder="Nama grup"
                            value={group.name}
                            onChange={(e) => handleRenameGroup(groupIndex, e.target.value)}
                            className="h-7 bg-background/70 text-xs font-semibold"
                          />
                          <Button
                            type="button"
                            size="icon-xs"
                            variant="ghost"
                            aria-label={`Hapus grup ${group.name || groupIndex + 1}`}
                            onClick={() => handleRemoveGroup(groupIndex)}
                            className="text-muted-foreground hover:text-destructive cursor-pointer shrink-0"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <Input
                            aria-label={`Tambah opsi untuk ${group.name || `grup ${groupIndex + 1}`}`}
                            type="text"
                            placeholder="Tambah opsi..."
                            value={optionDrafts[groupIndex] || ''}
                            onChange={(e) =>
                              setOptionDrafts((prev) => ({
                                ...prev,
                                [groupIndex]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddOption(groupIndex);
                              }
                            }}
                            className="h-7 bg-background/70 text-xs"
                          />
                          <Button
                            type="button"
                            size="xs"
                            variant="secondary"
                            onClick={() => handleAddOption(groupIndex)}
                            disabled={!(optionDrafts[groupIndex] || '').trim()}
                            className="h-7 px-2.5 cursor-pointer shrink-0"
                          >
                            <Plus className="size-3" />
                            <span>Tambah</span>
                          </Button>
                        </div>

                        {suggestions.length > 0 && (
                          <div className="flex flex-wrap items-center gap-1">
                            {suggestions.slice(0, 6).map((suggestion) => (
                              <button
                                key={suggestion}
                                type="button"
                                onClick={() => handleAddOption(groupIndex, suggestion)}
                                className="inline-flex items-center gap-1 rounded-full border border-dashed border-border/70 px-2 py-0.5 text-[11px] text-muted-foreground hover:border-primary/60 hover:text-foreground transition-colors cursor-pointer"
                              >
                                <Plus className="size-2.5" />
                                {suggestion}
                              </button>
                            ))}
                          </div>
                        )}

                        {group.options.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {group.options.map((opt) => {
                              const swatch = group.name.toLowerCase().includes('warna')
                                ? resolveColorSwatch(opt)
                                : null;
                              const linkedPhoto = group.optionImages?.[opt];
                              const isLinkingThis =
                                activePhotoTarget?.groupIndex === groupIndex &&
                                activePhotoTarget?.option === opt;
                              return (
                                <Badge
                                  key={opt}
                                  variant={isLinkingThis ? 'default' : 'outline'}
                                  className={`h-7 gap-1.5 rounded-full pl-2 pr-1 text-xs font-medium transition-colors ${
                                    isLinkingThis
                                      ? 'border-primary bg-primary text-primary-foreground'
                                      : 'border-border/80 bg-background/80 text-foreground'
                                  }`}
                                >
                                  {swatch && (
                                    <span
                                      className="size-2.5 rounded-full border border-black/20 shrink-0"
                                      style={{ backgroundColor: swatch }}
                                      aria-hidden="true"
                                    />
                                  )}
                                  <span>{opt}</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isLinkingThis) {
                                        setActivePhotoTarget(null);
                                        setVariantUrlDraft('');
                                      } else {
                                        setActivePhotoTarget({ groupIndex, option: opt });
                                        setVariantUrlDraft(linkedPhoto || '');
                                      }
                                    }}
                                    aria-label={`Atur foto varian ${opt}`}
                                    title={linkedPhoto ? 'Ubah foto varian' : 'Tautkan foto varian'}
                                    className="inline-flex items-center justify-center rounded-full p-0.5 hover:bg-muted/60 cursor-pointer"
                                  >
                                    {linkedPhoto ? (
                                      <img
                                        src={getMerchandiseImageUrl(linkedPhoto)}
                                        alt=""
                                        className="size-4 rounded-full object-cover ring-1 ring-border/60"
                                      />
                                    ) : (
                                      <ImageIcon className="size-3 opacity-70" />
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOption(groupIndex, opt)}
                                    aria-label={`Hapus opsi ${opt}`}
                                    className="rounded-full p-0.5 opacity-70 hover:opacity-100 hover:text-destructive cursor-pointer"
                                  >
                                    <X className="size-3" />
                                  </button>
                                </Badge>
                              );
                            })}
                          </div>
                        )}

                        {activePhotoTarget?.groupIndex === groupIndex && (
                          <div className="rounded-lg border border-border/80 bg-background/90 p-2.5 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-foreground truncate">
                                Foto: {activePhotoTarget.option}
                              </span>
                              <div className="flex items-center gap-1 shrink-0">
                                {group.optionImages?.[activePhotoTarget.option] && (
                                  <Button
                                    type="button"
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => {
                                      setOptionImage(groupIndex, activePhotoTarget.option, null);
                                      setVariantUrlDraft('');
                                    }}
                                    className="h-6 px-1.5 text-[11px] text-destructive hover:text-destructive cursor-pointer"
                                  >
                                    Lepas
                                  </Button>
                                )}
                                <Button
                                  type="button"
                                  size="icon-xs"
                                  variant="ghost"
                                  aria-label="Tutup panel foto varian"
                                  onClick={() => {
                                    setActivePhotoTarget(null);
                                    setVariantUrlDraft('');
                                  }}
                                  className="size-6 cursor-pointer"
                                >
                                  <X className="size-3.5" />
                                </Button>
                              </div>
                            </div>

                            {(form.image_urls || []).length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {(form.image_urls || []).map((imgUrl, idx) => {
                                  const selected =
                                    group.optionImages?.[activePhotoTarget.option] === imgUrl;
                                  return (
                                    <button
                                      key={imgUrl}
                                      type="button"
                                      onClick={() => {
                                        setOptionImage(
                                          groupIndex,
                                          activePhotoTarget.option,
                                          imgUrl,
                                        );
                                        setVariantUrlDraft(imgUrl);
                                      }}
                                      aria-label={`Pilih foto galeri ${idx + 1} untuk ${activePhotoTarget.option}`}
                                      className={`relative size-10 overflow-hidden rounded-lg border-2 transition-all cursor-pointer ${
                                        selected
                                          ? 'border-primary ring-1 ring-primary/40'
                                          : 'border-border/50 opacity-75 hover:opacity-100'
                                      }`}
                                    >
                                      <img
                                        src={getMerchandiseImageUrl(imgUrl)}
                                        alt=""
                                        className="h-full w-full object-cover"
                                      />
                                    </button>
                                  );
                                })}
                              </div>
                            )}

                            <div className="flex items-center gap-1.5">
                              <div className="relative flex-1 min-w-0">
                                <Link2 className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground" />
                                <Input
                                  aria-label={`Link foto untuk ${activePhotoTarget.option}`}
                                  type="url"
                                  placeholder="Link foto..."
                                  value={variantUrlDraft}
                                  onChange={(e) => setVariantUrlDraft(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      setOptionImage(
                                        groupIndex,
                                        activePhotoTarget.option,
                                        variantUrlDraft,
                                      );
                                    }
                                  }}
                                  className="h-7 pl-8 text-xs"
                                />
                              </div>
                              <Button
                                type="button"
                                size="xs"
                                variant="secondary"
                                disabled={!variantUrlDraft.trim()}
                                onClick={() =>
                                  setOptionImage(
                                    groupIndex,
                                    activePhotoTarget.option,
                                    variantUrlDraft,
                                  )
                                }
                                className="h-7 px-2.5 cursor-pointer shrink-0"
                              >
                                Terapkan
                              </Button>
                            </div>

                            <input
                              ref={variantFileInputRef}
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                e.target.value = '';
                                if (file) {
                                  setPendingCropMerch({ file, mode: 'variant' });
                                }
                              }}
                            />
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              disabled={uploadingVariantPhoto}
                              onClick={() => variantFileInputRef.current?.click()}
                              className="w-full h-7 text-xs cursor-pointer"
                            >
                              {uploadingVariantPhoto ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Upload className="size-3" />
                              )}
                              <span>
                                {uploadingVariantPhoto ? 'Mengunggah...' : 'Unggah Foto'}
                              </span>
                            </Button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
      </AdminFormModal>

      <ImageCropperDialog
        file={pendingCropMerch?.file ?? null}
        title="Crop Foto Produk"
        aspectPresets={[
          {
            id: '1:1',
            label: '1:1',
            ratio: 1,
            targetWidth: UPLOAD_LIMITS.productMaxDimension,
            targetHeight: UPLOAD_LIMITS.productMaxDimension,
          },
        ]}
        initialAspectId="1:1"
        maxDimension={UPLOAD_LIMITS.productMaxDimension}
        preferredFormat="webp"
        quality={0.9}
        onClose={() => setPendingCropMerch(null)}
        onConfirm={async (result) => {
          const target = pendingCropMerch;
          setPendingCropMerch(null);
          if (!target) return;
          if (target.mode === 'variant') {
            await handleVariantPhotoUpload(result.file, true);
          } else {
            await handleImageUpload(result.file, true);
          }
        }}
      />
    </>
  );
}
