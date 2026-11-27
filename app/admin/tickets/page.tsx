'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Ticket, CheckCircle2, Layers, Users } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { AdminMetricCard } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';
import {
  TicketsToolbar,
  TicketsList,
  TicketsModal,
  type TicketTierForm,
} from './_components';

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

export default function TicketsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [tiers, setTiers] = useState<TicketTierForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<TicketTierForm | null>(null);
  const [form, setForm] = useState<TicketTierForm>(EMPTY_TIER_FORM);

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
      .select('*')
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
      void revalidatePublicContent();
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

  const handleDeleteTier = async (id: string) => {
    if (
      !confirm(
        'Hapus kategori tiket ini? Tiket yang telah dibeli mungkin terpengaruh.'
      )
    ) {
      return;
    }

    try {
      const { error } = await supabase.from('ticket_tiers').delete().eq('id', id);

      if (error) throw error;
      toast.success('Kategori tiket berhasil dihapus');
      void revalidatePublicContent();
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

  return (
    <div className="flex flex-col gap-5 pb-10">
      <TicketsToolbar
        events={events}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
        onAddTier={handleOpenAdd}
        totalTiers={tiers.length}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <AdminMetricCard label="Kategori" value={tiers.length} icon={Layers} tone="primary" />
        <AdminMetricCard label="Aktif Dijual" value={activeCount} icon={CheckCircle2} tone="success" />
        <AdminMetricCard label="Tiket Terjual" value={totalSold} icon={Users} tone="info" />
        <AdminMetricCard label="Sisa Kuota" value={totalAvailable} icon={Ticket} tone="default" />
      </div>

      <Card className="overflow-hidden py-0">
        <TicketsList
          tiers={tiers}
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
    </div>
  );
}
