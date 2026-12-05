'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import type { EventItem, InvitationItem } from '@/lib/types';
import { RSVPView } from './RSVPView';

export function RsvpPageView() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  const selectedEvent = events.find((ev) => ev.id === selectedEventId);
  useAdminBreadcrumb(
    selectedEvent ? { trail: [{ label: selectedEvent.title }] } : null,
  );

  useEffect(() => {
    const fetchData = async () => {
      const [eRes, iRes] = await Promise.all([
        supabase
          .from('events')
          .select('id, title, slug, date, location, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('invitations')
          .select(
            'id, guest_id, event_id, rsvp_status, checked_in, checked_in_at, created_at, guests(id, name, slug, category, gender, whatsapp)',
          )
          .order('created_at', { ascending: false }),
      ]);
      if (eRes.data) {
        const rows = eRes.data as EventItem[];
        setEvents(rows);
        if (rows.length > 0) {
          setSelectedEventId((prev) => prev || rows[0].id);
        }
      }
      if (iRes.data) setInvitations(iRes.data as unknown as InvitationItem[]);
    };
    void fetchData();
  }, []);

  return (
    <div className="pb-10">
      <RSVPView
        events={events}
        invitations={invitations}
        selectedEventId={selectedEventId}
        setSelectedEventId={setSelectedEventId}
      />
    </div>
  );
}
