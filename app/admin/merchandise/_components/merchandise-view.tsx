'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Boxes, Package, ShoppingBag } from 'lucide-react';
import { toast } from 'sonner';
import { slugifyText } from '@/lib/assets';
import {
  normalizeMerchandiseVariants,
  resolveMerchandiseCategories,
} from '@/lib/merchandise';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import type { EventItem } from '@/lib/types';
import { AdminStatStrip, ConfirmAlertDialog } from '@/app/admin/_components';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import { MerchandiseToolbar } from './merchandise-toolbar';
import { MerchandiseList } from './merchandise-list';
import { MerchandiseModal, type MerchandiseItem } from './merchandise-modal';

const EMPTY_MERCH_FORM: MerchandiseItem = {
  name: '',
  description: '',
  price: 0,
  stock: 0,
  category: 'Umum',
  image_url: '',
  image_urls: [],
  variants: [],
  event_id: null,
  is_active: true,
  is_featured: false,
  sort_order: 0,
};

export function MerchandiseView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [products, setProducts] = useState<MerchandiseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('Semua Kategori');
  const [searchQuery, setSearchQuery] = useState('');

  const selectedScopeLabel =
    selectedEventId === 'general'
      ? 'Merchandise Umum'
      : selectedEventId !== 'all'
        ? events.find((ev) => ev.id === selectedEventId)?.title
        : undefined;

  useAdminBreadcrumb(
    selectedScopeLabel
      ? {
          parentOnClick: () => setSelectedEventId('all'),
          trail: [{ label: selectedScopeLabel }],
        }
      : null,
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MerchandiseItem | null>(null);
  const [form, setForm] = useState<MerchandiseItem>(EMPTY_MERCH_FORM);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<MerchandiseItem | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      const { data } = await supabase
        .from('events')
        .select('id, title, date')
        .order('created_at', { ascending: false });

      if (data) {
        setEvents(data as EventItem[]);
      }
    };
    void fetchEvents();
  }, []);

  const queryProducts = useCallback(async (): Promise<MerchandiseItem[]> => {
    let query = supabase
      .from('merchandise')
      .select(`
        id,
        name,
        slug,
        description,
        price,
        stock,
        category,
        image_url,
        image_urls,
        variants,
        event_id,
        is_active,
        is_featured,
        sort_order,
        created_at,
        events (
          id,
          title
        )
      `)
      .order('sort_order', { ascending: true })
      .order('created_at', { ascending: false });

    if (selectedEventId === 'general') {
      query = query.is('event_id', null);
    } else if (selectedEventId !== 'all') {
      query = query.eq('event_id', selectedEventId);
    }

    const { data, error } = await query;
    if (error) throw error;
    return (data as unknown as MerchandiseItem[]) || [];
  }, [selectedEventId]);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const list = await queryProducts();
      setProducts(list);
    } catch (err: unknown) {
      console.error('Error fetching merchandise:', err);
      toast.error(
        'Gagal memuat merchandise: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setLoading(false);
    }
  }, [queryProducts]);

  useEffect(() => {
    let active = true;
    queryProducts()
      .then((list) => {
        if (!active) return;
        setProducts(list);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        console.error('Error fetching merchandise:', err);
        toast.error(
          'Gagal memuat merchandise: ' +
            (err instanceof Error ? err.message : 'Coba lagi')
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [queryProducts]);

  const handleOpenAdd = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_MERCH_FORM,
      event_id:
        selectedEventId !== 'all' && selectedEventId !== 'general'
          ? selectedEventId
          : null,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (item: MerchandiseItem) => {
    setEditingItem(item);
    setForm({
      ...item,
      image_urls: Array.isArray(item.image_urls)
        ? item.image_urls
        : item.image_url
        ? [item.image_url]
        : [],
      variants: normalizeMerchandiseVariants(item.variants, { keepEmpty: true }),
      sort_order: item.sort_order ?? 0,
    });
    setIsModalOpen(true);
  };

  const resolveUniqueMerchSlug = async (
    rawName: string,
    excludeId?: string
  ): Promise<string> => {
    const baseSlug = slugifyText(rawName) || `merch-${Date.now()}`;
    const { data: existing } = await supabase
      .from('merchandise')
      .select('id, slug')
      .ilike('slug', `${baseSlug}%`);

    const taken = new Set(
      (existing || [])
        .filter(
          (row: { id: string; slug: string | null }) =>
            row.id !== excludeId && Boolean(row.slug)
        )
        .map((row: { slug: string | null }) => row.slug as string)
    );

    if (!taken.has(baseSlug)) return baseSlug;
    let suffix = 2;
    while (taken.has(`${baseSlug}-${suffix}`)) {
      suffix += 1;
    }
    return `${baseSlug}-${suffix}`;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      return toast.error('Nama merchandise wajib diisi.');
    }

    setSaving(true);
    try {
      const slug = await resolveUniqueMerchSlug(
        editingItem?.slug && form.name.trim() === editingItem.name.trim()
          ? editingItem.slug
          : form.name,
        editingItem?.id
      );

      const payload = {
        name: form.name.trim(),
        slug,
        description: form.description?.trim() || null,
        price: Number(form.price) || 0,
        stock: Number(form.stock) || 0,
        category: form.category?.trim() || 'Umum',
        image_url: form.image_urls?.[0] || form.image_url || null,
        image_urls: form.image_urls || [],
        variants: normalizeMerchandiseVariants(form.variants),
        event_id: form.event_id || null,
        is_active: form.is_active,
        is_featured: form.is_featured,
        sort_order: Number.isFinite(Number(form.sort_order)) ? Number(form.sort_order) : 0,
      };

      if (editingItem?.id) {
        const { error } = await supabase
          .from('merchandise')
          .update(payload)
          .eq('id', editingItem.id);

        if (error) throw error;
        toast.success('Merchandise berhasil diperbarui!');
      } else {
        const { error } = await supabase.from('merchandise').insert([payload]);
        if (error) throw error;
        toast.success('Merchandise baru berhasil ditambahkan!');
      }

      setIsModalOpen(false);
      void revalidatePublicContent('merch');
      void fetchProducts();
    } catch (err: unknown) {
      console.error('Error saving merchandise:', err);
      const pgErr = err as { code?: string };
      const message =
        pgErr?.code === '23505'
          ? 'Slug merchandise sudah digunakan. Gunakan nama lain.'
          : err instanceof Error
          ? err.message
          : 'Coba lagi';
      toast.error('Gagal menyimpan: ' + message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (item: MerchandiseItem) => {
    setPendingDeleteItem(item);
  };

  const executeDeleteMerchandise = async () => {
    if (!pendingDeleteItem?.id) return;

    try {
      const { error } = await supabase
        .from('merchandise')
        .delete()
        .eq('id', pendingDeleteItem.id);
      if (error) throw error;
      toast.success('Merchandise berhasil dihapus.');
      void revalidatePublicContent('merch');
      void fetchProducts();
    } catch (err: unknown) {
      console.error('Error deleting merchandise:', err);
      toast.error(
        'Gagal menghapus: ' + (err instanceof Error ? err.message : 'Coba lagi')
      );
    }
  };

  const handleToggleActive = async (item: MerchandiseItem) => {
    try {
      const newState = !item.is_active;
      const { error } = await supabase
        .from('merchandise')
        .update({ is_active: newState })
        .eq('id', item.id);

      if (error) throw error;

      setProducts((prev) =>
        prev.map((p) => (p.id === item.id ? { ...p, is_active: newState } : p))
      );
      void revalidatePublicContent('merch');
      toast.success(
        `Status "${item.name}" diubah ke ${newState ? 'Aktif' : 'Nonaktif'}.`
      );
    } catch (err: unknown) {
      console.error('Error toggling status:', err);
      toast.error(
        'Gagal mengubah status: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    }
  };

  const availableCategories = useMemo(
    () => resolveMerchandiseCategories(products, { includeDefaults: true }),
    [products],
  );

  const filteredProducts = products.filter((p) => {
    if (selectedCategory !== 'Semua Kategori' && p.category !== selectedCategory) {
      return false;
    }
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description && p.description.toLowerCase().includes(q)) ||
      (p.events?.title && p.events.title.toLowerCase().includes(q))
    );
  });

  const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
  const activeMerchCount = products.filter((p) => p.is_active).length;

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Merchandise"
        items={[
          { label: 'Total Produk', value: filteredProducts.length, icon: Package },
          { label: 'Total Stok', value: `${totalStock} pcs`, icon: Boxes },
          { label: 'Aktif Katalog', value: activeMerchCount, icon: ShoppingBag },
        ]}
      />

      <MerchandiseToolbar
        events={events}
        categories={availableCategories}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAddProduct={handleOpenAdd}
      />

      <MerchandiseList
        products={filteredProducts}
        onEditProduct={handleOpenEdit}
        onDeleteProduct={handleDelete}
        onToggleActive={handleToggleActive}
        loading={loading}
      />

      <MerchandiseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        form={form}
        setForm={setForm}
        isEditing={!!editingItem}
        onSave={handleSave}
        saving={saving}
        events={events}
        availableCategories={availableCategories}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteItem)}
        onOpenChange={(open) => !open && setPendingDeleteItem(null)}
        title={`Hapus merchandise "${pendingDeleteItem?.name || ''}"?`}
        description="Produk akan dihapus dari katalog secara permanen."
        confirmLabel="Hapus Produk"
        onConfirm={executeDeleteMerchandise}
      />
    </div>
  );
}
