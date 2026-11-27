'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { CalendarDays, MapPin, Video } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { AdminMetricCard } from '@/app/admin/_components';
import { slugifyText, getEventSlug } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import type { EventItem } from '@/lib/types';
import {
  EventsToolbar,
  EventsList,
  EventsAdd,
  type EventFormState,
} from './_components';

const EMPTY_EVENT_FORM: EventFormState = {
  title: '',
  slug: '',
  creator: '',
  date: '',
  location: '',
  description: '',
  gmaps_url: '',
  youtube_url: '',
  spotify_url: '',
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const queryEvents = useCallback(async () => {
    const { data } = await supabase
      .from('events')
      .select('*')
      .order('date', { ascending: true });
    return (data as EventItem[] | null) ?? [];
  }, []);

  const fetchData = useCallback(async () => {
    const rows = await queryEvents();
    setEvents(rows);
    setLoading(false);
  }, [queryEvents]);

  useEffect(() => {
    let active = true;
    queryEvents().then((rows) => {
      if (!active) return;
      setEvents(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [queryEvents]);

  const resolveUniqueEventSlug = async (
    rawSlug: string,
    excludeId?: string
  ): Promise<string> => {
    const baseSlug = slugifyText(rawSlug) || `pementasan-${Date.now()}`;
    const { data: existing } = await supabase
      .from('events')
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

  const removeEventStorageFolder = async (eventId: string) => {
    const collectPaths = async (prefix: string): Promise<string[]> => {
      const { data: items } = await supabase.storage
        .from('assets')
        .list(prefix, { limit: 200 });
      if (!items || items.length === 0) return [];
      const paths: string[] = [];
      for (const item of items) {
        const fullPath = `${prefix}/${item.name}`;
        if (item.id === null) {
          paths.push(...(await collectPaths(fullPath)));
        } else {
          paths.push(fullPath);
        }
      }
      return paths;
    };

    try {
      const filesToRemove = await collectPaths(eventId);
      if (filesToRemove.length > 0) {
        await supabase.storage.from('assets').remove(filesToRemove);
      }
    } catch (storageErr) {
      console.warn('Storage cleanup notice:', storageErr);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventForm.title.trim()) return;

    const rawSlugInput = eventForm.slug?.trim();
    const resolvedSlug = await resolveUniqueEventSlug(
      editingEvent
        ? rawSlugInput || editingEvent.slug || eventForm.title
        : rawSlugInput || eventForm.title,
      editingEvent?.id
    );

    const payload = {
      title: eventForm.title.trim(),
      slug: resolvedSlug,
      creator: eventForm.creator?.trim() || '',
      date: eventForm.date || null,
      location: eventForm.location?.trim() || '',
      description: eventForm.description?.trim() || '',
      gmaps_url: eventForm.gmaps_url?.trim() || '',
      youtube_url: eventForm.youtube_url?.trim() || null,
      spotify_url: eventForm.spotify_url?.trim() || null,
    };

    if (editingEvent) {
      const { error } = await supabase
        .from('events')
        .update(payload)
        .eq('id', editingEvent.id);
      if (error) {
        const message =
          error.code === '23505'
            ? 'Slug URL sudah dipakai pementasan lain. Gunakan slug berbeda.'
            : error.message;
        toast.error('Gagal memperbarui pementasan: ' + message);
      } else {
        toast.success('Jadwal pementasan berhasil diperbarui!');
        setEditingEvent(null);
        setEventForm(EMPTY_EVENT_FORM);
        setIsModalOpen(false);
        void revalidatePublicContent();
        void fetchData();
      }
    } else {
      const { error } = await supabase.from('events').insert([payload]);
      if (error) {
        const message =
          error.code === '23505'
            ? 'Slug URL sudah dipakai pementasan lain. Gunakan slug berbeda.'
            : error.message;
        toast.error('Gagal menambahkan pementasan: ' + message);
      } else {
        toast.success('Pementasan baru berhasil ditambahkan!');
        setEventForm(EMPTY_EVENT_FORM);
        setIsModalOpen(false);
        void revalidatePublicContent();
        void fetchData();
      }
    }
  };

  const handleDeleteEvent = async (id: string) => {
    if (
      !confirm(
        'Hapus pementasan ini? Aset visual yang terkait di storage juga akan dibersihkan.'
      )
    ) {
      return;
    }

    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) {
      const message =
        error.code === '23503'
          ? 'Pementasan tidak dapat dihapus karena masih memiliki pesanan, tiket, merchandise, atau tamu undangan.'
          : error.message;
      toast.error('Gagal menghapus pementasan: ' + message);
      return;
    }

    await removeEventStorageFolder(id);
    toast.success('Pementasan berhasil dihapus.');
    void revalidatePublicContent();
    void fetchData();
  };

  const openAddModal = () => {
    setEditingEvent(null);
    setEventForm(EMPTY_EVENT_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    setEventForm({
      title: ev.title,
      slug: ev.slug || getEventSlug(ev),
      creator: ev.creator || '',
      date: ev.date || '',
      location: ev.location || '',
      description: ev.description || '',
      gmaps_url: ev.gmaps_url || '',
      youtube_url: ev.youtube_url || '',
      spotify_url: ev.spotify_url || '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEvent(null);
  };

  const withLocationCount = events.filter((ev) => Boolean(ev.location)).length;
  const withRecordingCount = events.filter((ev) => Boolean(ev.youtube_url)).length;

  return (
    <div className="flex flex-col gap-5 pb-10">
      <EventsToolbar events={events} onAddEvent={openAddModal} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminMetricCard
          label="Total Pementasan"
          value={events.length}
          icon={CalendarDays}
          tone="primary"
          hint="Seluruh jadwal pertunjukan terdaftar"
        />
        <AdminMetricCard
          label="Lokasi Terisi"
          value={withLocationCount}
          icon={MapPin}
          tone="info"
          hint="Memiliki alamat venue pementasan"
        />
        <AdminMetricCard
          label="Arsip Video"
          value={withRecordingCount}
          icon={Video}
          tone="success"
          hint="Terkait dengan tautan YouTube resmi"
        />
      </div>

      <Card className="overflow-hidden py-0">
        <EventsList
          events={events}
          loading={loading}
          onEditEvent={openEditModal}
          onDeleteEvent={handleDeleteEvent}
          onAddEvent={openAddModal}
        />
      </Card>

      <EventsAdd
        isOpen={isModalOpen}
        onClose={closeModal}
        eventForm={eventForm}
        setEventForm={setEventForm}
        isEditing={!!editingEvent}
        onSave={handleSaveEvent}
      />
    </div>
  );
}
