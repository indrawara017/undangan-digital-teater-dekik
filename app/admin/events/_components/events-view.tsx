'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { CalendarClock, CalendarDays, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { Card } from '@/components/ui/card';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import { AdminStatStrip, ConfirmAlertDialog, ImageCropperDialog } from '@/app/admin/_components';
import { getEventPosterUrl } from '@/lib/assets';
import { formatBytesToReadable } from '@/lib/image-crop';
import {
  extractEventDateOnly,
  getReferenceTimestamp,
  isPublicEventCompleted,
} from '@/lib/public-events';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import type { EventItem } from '@/lib/types';
import {
  removeEventStorageFolder,
  resolveUniqueEventSlug,
  syncLinimasaSafely,
  validateEventForm,
} from './event-helpers';
import { EventsToolbar } from './events-toolbar';
import { EventsList } from './events-list';
import { EventsAdd, type EventFormState } from './events-add';
import { UPLOAD_LIMITS } from '@/lib/config/limits';

const EventsStudioPanel = dynamic(
  () => import('./events-studio-panel').then((m) => m.EventsStudioPanel),
  { ssr: false },
);

const MAX_POSTER_FILE_BYTES = 15 * 1024 * 1024;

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

function revokePosterPreviewBlob(url: string | null) {
  if (url?.startsWith('blob:')) {
    URL.revokeObjectURL(url);
  }
}

function buildEventPayload(form: EventFormState, slug: string) {
  const normalizedDate =
    form.status === 'completed'
      ? extractEventDateOnly(form.date)
      : form.date.trim();

  const normalizedEndDate =
    form.status === 'upcoming' && form.end_date.trim()
      ? extractEventDateOnly(form.end_date)
      : null;

  return {
    title: form.title.trim(),
    slug,
    creator: form.creator?.trim() || '',
    director: form.director?.trim() || null,
    status: form.status,
    date: normalizedDate || null,
    end_date: normalizedEndDate,
    location: form.location?.trim() || '',
    description: form.description?.trim() || '',
    gmaps_url: form.gmaps_url?.trim() || '',
    youtube_url: form.youtube_url?.trim() || null,
  };
}

function formatEventSaveError(error: { code?: string; message: string }, isEditing: boolean): string {
  if (error.code === '23505') {
    return 'Slug URL sudah dipakai pementasan lain.';
  }
  const action = isEditing ? 'memperbarui' : 'menambahkan';
  return `Gagal ${action} pementasan: ${error.message}`;
}

export function EventsView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const [eventForm, setEventForm] = useState<EventFormState>(EMPTY_EVENT_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [studioEventId, setStudioEventId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingDeleteEventId, setPendingDeleteEventId] = useState<string | null>(null);
  const [posterFile, setPosterFile] = useState<File | null>(null);
  const [pendingCropPosterFile, setPendingCropPosterFile] = useState<File | null>(null);
  const [posterPreviewUrl, setPosterPreviewUrl] = useState<string | null>(null);
  const [posterCacheBust, setPosterCacheBust] = useState<number>(0);

  const resetPosterState = () => {
    setPosterPreviewUrl((prev) => {
      revokePosterPreviewBlob(prev);
      return null;
    });
    setPosterFile(null);
  };

  const handlePosterFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_POSTER_FILE_BYTES) {
      toast.error('Ukuran file poster maksimal 15MB.');
      return;
    }
    setPendingCropPosterFile(file);
  };

  const uploadEventPoster = async (eventId: string, file: File): Promise<boolean> => {
    const { error } = await supabase.storage
      .from('assets')
      .upload(`${eventId}/design.jpg`, file, {
        upsert: true,
        cacheControl: '60',
        contentType: file.type || 'image/jpeg',
      });

    if (error) {
      toast.error('Gagal mengunggah poster 9:16: ' + error.message);
      return false;
    }

    setPosterCacheBust(Date.now());
    return true;
  };

  const queryEvents = useCallback(async () => {
    const { data } = await supabase
      .from('events')
      .select(
        'id, title, slug, creator, director, status, date, end_date, location, gmaps_url, description, is_audio_enabled, audio_url, youtube_url, spotify_url, created_at',
      )
      .order('date', { ascending: false });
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

      const payload = buildEventPayload(eventForm, resolvedSlug);

      let targetId = editingEvent?.id;
      if (editingEvent) {
        const { error } = await supabase
          .from('events')
          .update(payload)
          .eq('id', editingEvent.id);
        if (error) {
          toast.error(formatEventSaveError(error, true));
          return;
        }
      } else {
        const { data: insertedRows, error } = await supabase
          .from('events')
          .insert([payload])
          .select('id');
        if (error) {
          toast.error(formatEventSaveError(error, false));
          return;
        }
        targetId = Array.isArray(insertedRows) ? insertedRows[0]?.id : undefined;
      }

      if (posterFile && targetId) {
        await uploadEventPoster(targetId, posterFile);
      }

      const synced = await syncLinimasaSafely();
      if (synced) {
        toast.success(
          editingEvent
            ? 'Pementasan berhasil diperbarui!'
            : 'Pementasan baru ditambahkan!',
        );
      } else {
        toast.warning('Pementasan tersimpan, tetapi sinkronisasi Linimasa gagal.');
      }

      closeModal();
      void revalidatePublicContent('events');
      void fetchData();
    } finally {
      setSaving(false);
    }
  };

  const executeDeleteEvent = async () => {
    if (!pendingDeleteEventId) return;

    const { error } = await supabase
      .from('events')
      .delete()
      .eq('id', pendingDeleteEventId);
    if (error) {
      toast.error(
        error.code === '23503'
          ? 'Pementasan tidak dapat dihapus karena masih memiliki data terkait.'
          : 'Gagal menghapus pementasan: ' + error.message,
      );
      return;
    }

    await removeEventStorageFolder(pendingDeleteEventId);
    if (studioEventId === pendingDeleteEventId) {
      setStudioEventId(null);
    }

    const synced = await syncLinimasaSafely();
    if (synced) {
      toast.success('Pementasan berhasil dihapus.');
    } else {
      toast.warning('Pementasan terhapus, tetapi sinkronisasi Linimasa gagal.');
    }
    void revalidatePublicContent('events');
    void fetchData();
  };

  const openAddModal = () => {
    setEditingEvent(null);
    setValidationError(null);
    setEventForm(EMPTY_EVENT_FORM);
    resetPosterState();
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
    resetPosterState();
    setPosterPreviewUrl(getEventPosterUrl(ev.id, posterCacheBust || undefined));
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingEvent(null);
    setValidationError(null);
    resetPosterState();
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

  const studioEvent = studioEventId
    ? events.find((ev) => ev.id === studioEventId)
    : undefined;
  const pendingDeleteEvent = pendingDeleteEventId
    ? events.find((ev) => ev.id === pendingDeleteEventId)
    : undefined;

  useAdminBreadcrumb(
    studioEvent
      ? {
          parentOnClick: () => setStudioEventId(null),
          trail: [{ label: studioEvent.title }],
        }
      : null,
  );

  return (
    <div className="flex flex-col gap-4 pb-10">
      {studioEvent ? (
        <EventsStudioPanel
          event={studioEvent}
          onBack={() => setStudioEventId(null)}
          onEditEvent={openEditModal}
          onRefresh={fetchData}
        />
      ) : (
        <>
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
              posterVersion={posterCacheBust || undefined}
              onEditEvent={openEditModal}
              onDeleteEvent={setPendingDeleteEventId}
              onManageAssets={(ev) => setStudioEventId(ev.id)}
              onAddEvent={openAddModal}
            />
          </Card>
        </>
      )}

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
        posterPreviewUrl={posterPreviewUrl}
        onPosterFileChange={handlePosterFileChange}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteEventId)}
        onOpenChange={(open) => !open && setPendingDeleteEventId(null)}
        title={`Hapus pementasan "${pendingDeleteEvent?.title || 'ini'}"?`}
        description="Semua aset dan data terkait akan ikut dibersihkan."
        confirmLabel="Hapus Pementasan"
        onConfirm={executeDeleteEvent}
      />

      <ImageCropperDialog
        file={pendingCropPosterFile}
        title="Crop Poster (9:16)"
        aspectPresets={[
          {
            id: '9:16',
            label: '9:16',
            ratio: 9 / 16,
            targetWidth: 900,
            targetHeight: UPLOAD_LIMITS.posterMaxDimension,
          },
        ]}
        initialAspectId="9:16"
        maxDimension={UPLOAD_LIMITS.posterMaxDimension}
        preferredFormat="jpeg"
        quality={0.9}
        onClose={() => setPendingCropPosterFile(null)}
        onConfirm={(result) => {
          setPosterPreviewUrl((prev) => {
            revokePosterPreviewBlob(prev);
            return URL.createObjectURL(result.file);
          });
          setPosterFile(result.file);
          setPendingCropPosterFile(null);
          toast.success(
            `Poster siap (${formatBytesToReadable(result.originalSize)} → ${formatBytesToReadable(result.compressedSize)})`,
          );
        }}
      />
    </div>
  );
}
