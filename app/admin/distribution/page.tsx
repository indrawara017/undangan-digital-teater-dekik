'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { getEventSlug } from '@/lib/assets';
import { Send, Users, CheckCircle2, Clock, CalendarDays } from 'lucide-react';
import { toast } from 'sonner';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminEmptyState,
  AdminMetricCard,
  AdminPageHeader,
} from '@/app/admin/_components';
import type { EventItem, GuestItem, InvitationItem } from '@/lib/types';
import { DistributionToolbar, DistributionList } from './_components';

export default function DistributionPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');
  const [loading, setLoading] = useState(true);

  const [filterCategory, setFilterCategory] = useState<string>('Semua');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const queryData = useCallback(async () => {
    const [eRes, gRes, iRes] = await Promise.all([
      supabase.from('events').select('*').order('created_at', { ascending: false }),
      supabase.from('guests').select('*').order('created_at', { ascending: false }),
      supabase
        .from('invitations')
        .select('*, guests(*)')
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
    <div className="flex flex-col gap-5 pb-10">
      <AdminPageHeader
        icon={Send}
        title="Distribusi Undangan VIP"
        description="Kirim tautan undangan personal melalui WhatsApp atau salin URL undangan."
        actions={
          <Select value={selectedEventId || undefined} onValueChange={setSelectedEventId}>
            <SelectTrigger className="w-full sm:w-64">
              <SelectValue placeholder="Pilih Pementasan..." />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {events.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id}>
                    {ev.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        }
      />

      {selectedEventId ? (
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AdminMetricCard label="Total Database Tamu" value={guests.length} icon={Users} tone="default" />
            <AdminMetricCard label="Sudah Diundang" value={invitedGuestIds.length} icon={CheckCircle2} tone="success" />
            <AdminMetricCard label="Belum Dikirim" value={uninvitedCount} icon={Clock} tone="primary" />
          </div>

          <DistributionToolbar
            displayedCount={displayedGuests.length}
            invitedCount={invitedGuestIds.length}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filterCategory={filterCategory}
            setFilterCategory={setFilterCategory}
            categories={categories as string[]}
            filterStatus={filterStatus}
            setFilterStatus={setFilterStatus}
          />

          <Card className="overflow-hidden py-0">
            <DistributionList
              displayedGuests={displayedGuests}
              invitedGuestIds={invitedGuestIds}
              loading={loading}
              onCopyLink={handleCopyLink}
              onSendWA={handleSendWA}
            />
          </Card>
        </div>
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
