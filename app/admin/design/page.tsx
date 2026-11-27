'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Palette,
  ImageIcon,
  Music,
  Users,
  Layers,
  Handshake,
  Images,
} from 'lucide-react';
import { Card } from '@/components/ui/card';
import { AdminEmptyState } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';
import {
  DesignToolbar,
  DesignMainAssets,
  DesignAudioAssets,
  DesignCastAssigner,
  DesignLogos,
  DesignSponsors,
  DesignGallery,
} from './_components';

export default function DesignPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const queryEvents = useCallback(async () => {
    const { data } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });
    return (data as EventItem[] | null) ?? [];
  }, []);

  const fetchData = useCallback(async () => {
    const rows = await queryEvents();
    setEvents(rows);
    setSelectedEventId((prev) => prev || rows[0]?.id || '');
    setLoading(false);
  }, [queryEvents]);

  useEffect(() => {
    let active = true;
    queryEvents().then((rows) => {
      if (!active) return;
      setEvents(rows);
      setSelectedEventId((prev) => prev || rows[0]?.id || '');
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [queryEvents]);

  const selectedEvent = events.find((e) => e.id === selectedEventId);

  return (
    <div className="flex flex-col gap-6 pb-10">
      <DesignToolbar
        events={events}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
      />

      {selectedEventId ? (
        <div className="flex flex-col gap-8">
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                <ImageIcon className="size-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                  Aset Visual Utama
                </h2>
                <p className="text-xs text-muted-foreground">
                  Unggah poster pementasan, latar belakang, dan desain e-tiket digital.
                </p>
              </div>
            </div>
            <DesignMainAssets selectedEventId={selectedEventId} />
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                <Music className="size-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                  Soundtrack Pementasan
                </h2>
                <p className="text-xs text-muted-foreground">
                  Atur audio MP3 atmosferik dan tautan Spotify resmi untuk pementasan ini.
                </p>
              </div>
            </div>
            <DesignAudioAssets
              key={selectedEventId}
              selectedEvent={selectedEvent}
              fetchData={fetchData}
            />
          </section>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                <Users className="size-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                  Pemeran &amp; Tim untuk Pementasan
                </h2>
                <p className="text-xs text-muted-foreground">
                  Pilih seniman dari database anggota dan tetapkan perannya pada pementasan.
                </p>
              </div>
            </div>
            <DesignCastAssigner eventId={selectedEventId} />
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                  <Layers className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                    Logo Pementasan
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Logo penyelenggara atau kolaborator acara.
                  </p>
                </div>
              </div>
              <DesignLogos eventId={selectedEventId} />
            </section>

            <section className="flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                  <Handshake className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                    Sponsor Pementasan
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Kelola logo instansi sponsor dan mitra pendukung acara.
                  </p>
                </div>
              </div>
              <DesignSponsors eventId={selectedEventId} />
            </section>
          </div>

          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-primary-border bg-primary-soft text-primary-content">
                <Images className="size-4" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                  Galeri Dokumentasi
                </h2>
                <p className="text-xs text-muted-foreground">
                  Unggah foto dokumentasi pementasan atau balik layar yang ditampilkan di halaman publik Galeri.
                </p>
              </div>
            </div>
            <DesignGallery eventId={selectedEventId} />
          </section>
        </div>
      ) : loading ? (
        <Card className="p-8 text-center text-xs text-muted-foreground">
          Memuat daftar pementasan...
        </Card>
      ) : (
        <AdminEmptyState
          icon={Palette}
          title="Belum Ada Pementasan Terpilih"
          description="Silakan pilih atau buat Jadwal Pementasan terlebih dahulu melalui menu Kelola Pementasan untuk mulai mengatur aset visual."
        />
      )}
    </div>
  );
}
