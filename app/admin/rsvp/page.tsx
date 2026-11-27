'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { RSVPView } from './_components/RSVPView';
import type { EventItem, InvitationItem } from '@/lib/types';

export default function RSVPPage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [invitations, setInvitations] = useState<InvitationItem[]>([]);
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      const [eRes, iRes] = await Promise.all([
        supabase.from('events').select('*').order('created_at', { ascending: false }),
        supabase
          .from('invitations')
          .select('*, guests(*)')
          .order('created_at', { ascending: false }),
      ]);
      if (eRes.data) {
        const rows = eRes.data as EventItem[];
        setEvents(rows);
        if (rows.length > 0) {
          setSelectedEventId((prev) => prev || rows[0].id);
        }
      }
      if (iRes.data) setInvitations(iRes.data as InvitationItem[]);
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
