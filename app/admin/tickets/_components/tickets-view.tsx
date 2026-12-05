'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Ticket, CheckCircle2, Layers, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import { AdminStatStrip, ConfirmAlertDialog } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';
import { TicketsToolbar } from './tickets-toolbar';
import { TicketsList } from './tickets-list';
import { TicketsModal, type TicketTierForm } from './tickets-modal';

const EMPTY_TIER_FORM: TicketTierForm = {
  name: '',
  price: 0,
  quota: 50,
  available_quota: 50,
  max_per_order: 5,
  description: '',
  is_active: true,
  sort_order: 0,
};

export function TicketsView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [tiers, setTiers] = useState<TicketTierForm[]>([]);

  const selectedEvent = events.find((ev) => ev.id === selectedEventId);
  useAdminBreadcrumb(
    selectedEvent ? { trail: [{ label: selectedEvent.title }] } : null,
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<TicketTierForm | null>(null);
  const [form, setForm] = useState<TicketTierForm>(EMPTY_TIER_FORM);
  const [pendingDeleteTierId, setPendingDeleteTierId] = useState<string | null>(null);

  useEffect(() => {
    const fetchEvents = async () => {
      const { data } = await supabase
        .from('events')
        .select('id, title, date')
        .order('date', { ascending: false });

      if (data && data.length > 0) {
        setEvents(data as EventItem[]);
        setSelectedEventId((prev) => prev || data[0].id);
      } else {
        setLoading(false);
      }
    };
    void fetchEvents();
  }, []);

  const queryTiers = useCallback(async (eventId: string) => {
    const { data, error } = await supabase
      .from('ticket_tiers')
      .select(
        'id, event_id, name, description, price, quota, available_quota, max_per_order, sales_start, sales_end, is_active, sort_order, created_at',
      )
      .eq('event_id', eventId)
      .order('sort_order', { ascending: true })
      .order('price', { ascending: true });

    if (error) throw error;
    return (data as TicketTierForm[]) || [];
  }, []);

  const fetchTiers = useCallback(async () => {
    if (!selectedEventId) return;
    setLoading(true);
    try {
      const list = await queryTiers(selectedEventId);
      setTiers(list);
    } catch (err: unknown) {
      toast.error(
        'Gagal memuat kategori tiket: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setLoading(false);
    }
  }, [selectedEventId, queryTiers]);

  useEffect(() => {
    if (!selectedEventId) return;
    let active = true;
    queryTiers(selectedEventId)
      .then((list) => {
        if (!active) return;
        setTiers(list);
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        toast.error(
          'Gagal memuat kategori tiket: ' +
            (err instanceof Error ? err.message : 'Coba lagi')
        );
        setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEventId, queryTiers]);

  const handleOpenAdd = () => {
    setEditingTier(null);
    setForm(EMPTY_TIER_FORM);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (tier: TicketTierForm) => {
    setEditingTier(tier);
    setForm({ ...tier });
    setIsModalOpen(true);
  };

  const handleSaveTier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Nama tiket wajib diisi');
    if (!selectedEventId) return toast.error('Pilih pementasan terlebih dahulu');

    setSaving(true);
    try {
      if (editingTier && editingTier.id) {
        const { error } = await supabase
          .from('ticket_tiers')
          .update({
            name: form.name.trim(),
            price: form.price,
            quota: form.quota,
            available_quota: form.available_quota,
            max_per_order: form.max_per_order,
            description: form.description?.trim() || null,
            is_active: form.is_active,
            sort_order: form.sort_order || 0,
          })
          .eq('id', editingTier.id);

        if (error) throw error;
        toast.success('Kategori tiket berhasil diperbarui!');
      } else {
        const { error } = await supabase.from('ticket_tiers').insert([
          {
            event_id: selectedEventId,
            name: form.name.trim(),
            price: form.price,
            quota: form.quota,
            available_quota: form.available_quota,
            max_per_order: form.max_per_order,
            description: form.description?.trim() || null,
            is_active: form.is_active,
            sort_order: form.sort_order || 0,
          },
        ]);

        if (error) throw error;
        toast.success('Kategori tiket baru berhasil ditambahkan!');
      }

      setIsModalOpen(false);
      void revalidatePublicContent('events');
      void fetchTiers();
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan tiket: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTier = (id: string) => {
    setPendingDeleteTierId(id);
  };

  const executeDeleteTier = async () => {
    if (!pendingDeleteTierId) return;

    try {
      const { error } = await supabase
        .from('ticket_tiers')
        .delete()
        .eq('id', pendingDeleteTierId);

      if (error) throw error;
      toast.success('Kategori tiket berhasil dihapus');
      void revalidatePublicContent('events');
      void fetchTiers();
    } catch (err: unknown) {
      const pgErr = err as { code?: string };
      const message =
        pgErr?.code === '23503'
          ? 'Kategori tiket tidak dapat dihapus karena masih terkait dengan pesanan atau tiket aktif.'
          : err instanceof Error
          ? err.message
          : 'Coba lagi';
      toast.error('Gagal menghapus tiket: ' + message);
    }
  };

  const totalQuota = tiers.reduce((sum, t) => sum + (t.quota || 0), 0);
  const totalAvailable = tiers.reduce((sum, t) => sum + (t.available_quota || 0), 0);
  const totalSold = Math.max(0, totalQuota - totalAvailable);
  const activeCount = tiers.filter((t) => t.is_active).length;
  const normalizedQuery = searchQuery.toLowerCase().trim();
  const filteredTiers = tiers.filter((t) => {
    if (!normalizedQuery) return true;
    return (
      t.name.toLowerCase().includes(normalizedQuery) ||
      (t.description || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Tiket"
        items={[
          { label: 'Kategori', value: tiers.length, icon: Layers },
          { label: 'Aktif Dijual', value: activeCount, icon: CheckCircle2 },
          { label: 'Terjual', value: totalSold, icon: Users },
          { label: 'Sisa Kuota', value: totalAvailable, icon: Ticket },
        ]}
      />

      <TicketsToolbar
        events={events}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAddTier={handleOpenAdd}
      />

      <Card className="overflow-hidden py-0">
        <TicketsList
          tiers={filteredTiers}
          loading={loading}
          onEdit={handleOpenEdit}
          onDelete={handleDeleteTier}
          onAdd={handleOpenAdd}
        />
      </Card>

      <TicketsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        form={form}
        setForm={setForm}
        isEditing={!!editingTier}
        onSave={handleSaveTier}
        saving={saving}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteTierId)}
        onOpenChange={(open) => !open && setPendingDeleteTierId(null)}
        title={`Hapus kategori tiket "${
          tiers.find((t) => t.id === pendingDeleteTierId)?.name || 'ini'
        }"?`}
        description="Kategori tiket ini akan dihapus. Tiket yang sudah diterbitkan tetap aman jika masih terkait pesanan."
        confirmLabel="Hapus Kategori"
        onConfirm={executeDeleteTier}
      />
    </div>
  );
}
