'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getEventSlug } from '@/lib/assets';
import { Users, CheckCircle2, Clock, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import { AdminEmptyState, AdminStatStrip } from '@/app/admin/_components';
import type { EventItem, GuestItem, InvitationItem } from '@/lib/types';
import { DistributionToolbar } from './distribution-toolbar';
import { DistributionList } from './distribution-list';

export function DistributionView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const selectedEvent = events.find((ev) => ev.id === selectedEventId);
  useAdminBreadcrumb(
    selectedEvent ? { trail: [{ label: selectedEvent.title }] } : null,
  );

  const [filterCategory, setFilterCategory] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const queryData = useCallback(async () => {
    const [eRes, gRes, iRes] = await Promise.all([
      supabase
        .from('events')
        .select('id, title, slug, date, location, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('guests')
        .select('id, name, slug, category, gender, whatsapp, ai_message, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('invitations')
        .select(
          'id, guest_id, event_id, rsvp_status, checked_in, checked_in_at, created_at, guests(id, name, slug, category, gender, whatsapp, ai_message)',
        )
        .order('created_at', { ascending: false }),
    ]);
    return {
      events: (eRes.data as EventItem[] | null) ?? [],
      guests: (gRes.data as GuestItem[] | null) ?? [],
      invitations: (iRes.data as InvitationItem[] | null) ?? [],
    };
  }, []);

  const fetchData = useCallback(async () => {
    const result = await queryData();
    setEvents(result.events);
    setSelectedEventId((prev) => prev || result.events[0]?.id || '');
    setGuests(result.guests);
    setInvitations(result.invitations);
    setLoading(false);
  }, [queryData]);

  useEffect(() => {
    let active = true;
    queryData().then((result) => {
      if (!active) return;
      setEvents(result.events);
      setSelectedEventId((prev) => prev || result.events[0]?.id || '');
      setGuests(result.guests);
      setInvitations(result.invitations);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [queryData]);

  const ensureInvited = async (guestId: string) => {
    if (!selectedEventId) {
      toast.error('Pilih pementasan terlebih dahulu');
      return false;
    }
    const existing = invitations.find(
      (i) => i.event_id === selectedEventId && i.guest_id === guestId
    );
    if (!existing) {
      await supabase
        .from('invitations')
        .insert([{ event_id: selectedEventId, guest_id: guestId }]);
      void fetchData();
    }
    return true;
  };

  const getEventSlugLocal = () => {
    const ev = events.find((e) => e.id === selectedEventId);
    if (!ev) return '';
    return getEventSlug(ev);
  };

  const handleCopyLink = async (guest: GuestItem) => {
    const success = await ensureInvited(guest.id);
    if (!success) return;
    const url = `${window.location.origin}/undangan/${guest.slug}-${getEventSlugLocal()}`;
    navigator.clipboard.writeText(url);
    toast.success('Link undangan berhasil disalin!');
  };

  const handleSendWA = async (guest: GuestItem) => {
    if (!guest.whatsapp) return toast.error('Nomor WhatsApp tamu ini belum diisi.');
    const success = await ensureInvited(guest.id);
    if (!success) return;
    const url = `${window.location.origin}/undangan/${guest.slug}-${getEventSlugLocal()}`;

    let text = '';

    if (guest.category === 'Teater') {
      text = `*UNDANGAN PEMENTASAN TEATER DEKIK* 🎭\n\nHalo *${guest.name}*,\n\nKami mengundang Anda dan tim untuk hadir dalam pementasan terbaru kami — sebuah karya yang lahir dari proses panjang dan kolaborasi.\n\nKami percaya, kehadiran sesama pegiat teater akan memperkaya diskusi dan apresiasi karya ini.\n\n📍 Detail acara, lokasi, dan konfirmasi kehadiran (e-Tiket):\n👉 ${url}\n\nBersatu bersama dan terus berkarya, Teater Dekik Jaya! 🎭`;
    } else {
      const sapaan = guest.gender === 'Perempuan' ? 'Mbak' : 'Mas';
      text = `*UNDANGAN TEATER DEKIK* 🎭\n\nHalo ${sapaan} *${guest.name}*,\n\nKabar baik dari rumah kita dulu! Teater Dekik kembali naik panggung, dan sebagai bagian dari sejarah kami, kehadiran ${sapaan} akan sangat berarti bagi kami.\n\nYuk, lihat lagi karya-karya adik-adik yang meneruskan semangat ${sapaan} dulu.\n\n📍 Detail acara, lokasi, dan konfirmasi kehadiran (e-Tiket):\n👉 ${url}\n\nBersatu bersama dan terus berkarya, Teater Dekik Jaya! 🎭`;
    }

    const whatsappUrl = `https://wa.me/${guest.whatsapp}?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  const categories = [
    'Semua',
    ...Array.from(new Set(guests.map((g) => g.category).filter(Boolean))),
  ];

  const currentEventInvitations = invitations.filter(
    (i) => i.event_id === selectedEventId
  );
  const invitedGuestIds = currentEventInvitations.map((i) => i.guest_id);
  const displayedGuests = guests.filter((g) => {
    const matchCategory =
      filterCategory === 'Semua' || g.category === filterCategory;
    const matchSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase());
    const isInvited = invitedGuestIds.includes(g.id);
    const matchStatus =
      filterStatus === 'Semua' ||
      (filterStatus === 'Sudah' ? isInvited : !isInvited);
    return matchCategory && matchSearch && matchStatus;
  });

  const uninvitedCount = Math.max(0, guests.length - invitedGuestIds.length);

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Distribusi"
        items={[
          { label: 'Database Tamu', value: guests.length, icon: Users },
          { label: 'Sudah Diundang', value: invitedGuestIds.length, icon: CheckCircle2 },
          { label: 'Belum Dikirim', value: uninvitedCount, icon: Clock },
        ]}
      />

      <DistributionToolbar
        events={events}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        filterCategory={filterCategory}
        setFilterCategory={setFilterCategory}
        categories={categories as string[]}
        filterStatus={filterStatus}
        setFilterStatus={setFilterStatus}
      />

      {selectedEventId ? (
        <Card className="overflow-hidden py-0">
          <DistributionList
            displayedGuests={displayedGuests}
            invitedGuestIds={invitedGuestIds}
            loading={loading}
            onCopyLink={handleCopyLink}
            onSendWA={handleSendWA}
          />
        </Card>
      ) : loading ? (
        <Card className="p-8 text-center text-xs text-muted-foreground">
          Memuat distribusi undangan...
        </Card>
      ) : (
        <AdminEmptyState
          icon={CalendarDays}
          title="Pilih Jadwal Pementasan"
          description="Silakan tentukan pementasan terlebih dahulu pada pemilih di atas untuk mulai mendistribusikan undangan."
        />
      )}
    </div>
  );
}
