'use client';

import { useState, useEffect, useCallback } from 'react';
import { CalendarClock, CalendarDays, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/card';
import { AdminStatStrip, ConfirmAlertDialog } from '@/app/admin/_components';
import { slugifyText } from '@/lib/assets';
import {
  extractEventDateOnly,
  getReferenceTimestamp,
  hasExplicitEventTime,
  isPublicEventCompleted,
  parseEventDate,
} from '@/lib/public-events';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { syncGlobalHistoryWithEvents } from '@/lib/timeline-sync';
import type { EventItem } from '@/lib/types';
import {
  EventsToolbar,
  EventsList,
  EventsAdd,
  type EventFormState,
} from './_components';

const EMPTY_EVENT_FORM: EventFormState = {
  title: '',
  creator: '',
  director: '',
  status: 'upcoming',
  date: '',
  end_date: '',
  description: '',
  location: '',
  gmaps_url: '',
  youtube_url: '',
};

export default function EventsPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingDeleteEventId, setPendingDeleteEventId] = useState<string | null>(null);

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

  const validateEventForm = (form: EventFormState): string | null => {
    if (!form.title.trim()) {
      return 'Nama pementasan wajib diisi.';
    }

    if (form.status === 'upcoming') {
      if (!form.date.trim() || !parseEventDate(form.date)) {
        return 'Pilih tanggal mulai pementasan.';
      }
      if (!hasExplicitEventTime(form.date)) {
        return 'Isi jam mulai pementasan.';
      }
      if (form.end_date.trim()) {
        const startDateOnly = extractEventDateOnly(form.date);
        const endDateOnly = extractEventDateOnly(form.end_date);
        if (!endDateOnly || !parseEventDate(form.end_date)) {
          return 'Format tanggal selesai tidak valid.';
        }
        if (startDateOnly && endDateOnly < startDateOnly) {
          return 'Tanggal selesai tidak boleh lebih awal dari tanggal mulai.';
        }
      }
      return null;
    }

    if (!form.date.trim() || !parseEventDate(form.date)) {
      return 'Pilih tanggal pelaksanaan pementasan yang sudah selesai.';
    }

    return null;
  };

  const syncLinimasaSafely = async (): Promise<boolean> => {
    try {
      await syncGlobalHistoryWithEvents();
      return true;
    } catch (syncErr) {
      console.warn('Timeline auto-sync notice:', syncErr);
      return false;
    }
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    const formError = validateEventForm(eventForm);
    if (formError) {
      setValidationError(formError);
      return;
    }

    setValidationError(null);
    setSaving(true);

    try {
      const resolvedSlug =
        editingEvent?.slug?.trim() ||
        (await resolveUniqueEventSlug(eventForm.title, editingEvent?.id));

      const normalizedDate =
        eventForm.status === 'completed'
          ? extractEventDateOnly(eventForm.date)
          : eventForm.date.trim();

      const normalizedEndDate =
        eventForm.status === 'upcoming' && eventForm.end_date.trim()
          ? extractEventDateOnly(eventForm.end_date)
          : null;

      const payload = {
        title: eventForm.title.trim(),
        slug: resolvedSlug,
        creator: eventForm.creator?.trim() || '',
        director: eventForm.director?.trim() || null,
        status: eventForm.status,
        date: normalizedDate || null,
        end_date: normalizedEndDate,
        location: eventForm.location?.trim() || '',
        description: eventForm.description?.trim() || '',
        gmaps_url: eventForm.gmaps_url?.trim() || '',
        youtube_url: eventForm.youtube_url?.trim() || null,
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
          return;
        }

        const synced = await syncLinimasaSafely();
        if (synced) {
          toast.success('Pementasan & Linimasa Sejarah berhasil diperbarui!');
        } else {
          toast.warning('Pementasan tersimpan, tetapi sinkronisasi berkas Linimasa Storage gagal.');
        }
        setEditingEvent(null);
        setEventForm(EMPTY_EVENT_FORM);
        setIsModalOpen(false);
        void revalidatePublicContent();
        void fetchData();
      } else {
        const { error } = await supabase.from('events').insert([payload]);
        if (error) {
          const message =
            error.code === '23505'
              ? 'Slug URL sudah dipakai pementasan lain. Gunakan slug berbeda.'
              : error.message;
          toast.error('Gagal menambahkan pementasan: ' + message);
          return;
        }

        const synced = await syncLinimasaSafely();
        if (synced) {
          toast.success('Pementasan baru ditambahkan & masuk ke Linimasa Sejarah!');
        } else {
          toast.warning('Pementasan ditambahkan, tetapi sinkronisasi berkas Linimasa Storage gagal.');
        }
        setEventForm(EMPTY_EVENT_FORM);
        setIsModalOpen(false);
        void revalidatePublicContent();
        void fetchData();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteEvent = (id: string) => {
    setPendingDeleteEventId(id);
  };

  const executeDeleteEvent = async () => {
    if (!pendingDeleteEventId) return;

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', pendingDeleteEventId);
    if (error) {
      const message =
        error.code === '23503'
          ? 'Pementasan tidak dapat dihapus karena masih memiliki pesanan, tiket, merchandise, atau tamu undangan.'
          : error.message;
      toast.error('Gagal menghapus pementasan: ' + message);
      return;
    }

    await removeEventStorageFolder(pendingDeleteEventId);
    const synced = await syncLinimasaSafely();
    if (synced) {
      toast.success('Pementasan & entri Linimasa Sejarah berhasil dihapus.');
    } else {
      toast.warning('Pementasan terhapus, tetapi sinkronisasi berkas Linimasa Storage gagal.');
    }
    void revalidatePublicContent();
    void fetchData();
  };

  const openAddModal = () => {
    setEditingEvent(null);
    setValidationError(null);
    setEventForm(EMPTY_EVENT_FORM);
    setIsModalOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    const refTime = getReferenceTimestamp();
    const resolvedStatus =
      ev.status ?? (isPublicEventCompleted(ev, refTime) ? 'completed' : 'upcoming');

    setEditingEvent(ev);
    setValidationError(null);
    setEventForm({
      title: ev.title,
      creator: ev.creator || '',
      director: ev.director || '',
      status: resolvedStatus,
      date: ev.date || '',
      end_date: ev.end_date || '',
      description: ev.description || '',
      location: ev.location || '',
      gmaps_url: ev.gmaps_url || '',
      youtube_url: ev.youtube_url || '',
    });
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEvent(null);
    setValidationError(null);
  };

  const refNow = getReferenceTimestamp();
  const completedCount = events.filter((ev) => isPublicEventCompleted(ev, refNow)).length;
  const upcomingCount = Math.max(0, events.length - completedCount);

  const normalizedQuery = searchQuery.toLowerCase().trim();
  const filteredEvents = events.filter((ev) => {
    if (!normalizedQuery) return true;
    return (
      ev.title.toLowerCase().includes(normalizedQuery) ||
      (ev.creator || '').toLowerCase().includes(normalizedQuery) ||
      (ev.director || '').toLowerCase().includes(normalizedQuery) ||
      (ev.location || '').toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Pementasan"
        items={[
          { label: 'Total Pementasan', value: events.length, icon: CalendarDays },
          { label: 'Akan Dimulai', value: upcomingCount, icon: CalendarClock },
          { label: 'Sudah Selesai', value: completedCount, icon: CheckCircle2 },
        ]}
      />

      <EventsToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        onAddEvent={openAddModal}
      />

      <Card className="overflow-hidden py-0">
        <EventsList
          events={filteredEvents}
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
        setEventForm={(nextForm) => {
          setValidationError(null);
          setEventForm(nextForm);
        }}
        isEditing={!!editingEvent}
        onSave={handleSaveEvent}
        saving={saving}
        validationError={validationError}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteEventId)}
        onOpenChange={(open) => !open && setPendingDeleteEventId(null)}
        title={`Hapus pementasan "${
          events.find((ev) => ev.id === pendingDeleteEventId)?.title || 'ini'
        }"?`}
        description="Aset visual di storage dan entri terkait di Linimasa Sejarah juga akan dibersihkan."
        confirmLabel="Hapus Pementasan"
        onConfirm={executeDeleteEvent}
      />
    </div>
  );
}
