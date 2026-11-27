import { cache } from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { Metadata } from 'next';
import { supabase } from '@/lib/supabase';
import { getEventSlug } from '@/lib/assets';
import { getQrSecret, signTicketPayload } from '@/lib/ticket-crypto';
import { getServerDbClient } from '@/lib/supabase-server';
import type { EventItem, GuestItem } from '@/lib/types';
import GuestClient from './_components/guest-client';

export const revalidate = 0;

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

const findGuestBySlug = cache(async (slug: string): Promise<GuestItem | null> => {
  const db = getServerDbClient();

  const { data: exactGuest } = await db
    .from('guests')
    .select('*')
    .eq('slug', slug)
    .maybeSingle();

  if (exactGuest) return exactGuest as GuestItem;

  // Compound slug "{guestSlug}-{eventSlug}": persempit pencarian berdasar segmen awal
  const firstSegment = slug.split('-')[0];
  let candidates: Array<{ id: string; slug: string }> | null = null;
  if (firstSegment) {
    const { data } = await db
      .from('guests')
      .select('id, slug')
      .ilike('slug', `${firstSegment}%`);
    candidates = data;
  }

  if (!candidates || candidates.length === 0) {
    const { data } = await db.from('guests').select('id, slug');
    candidates = data;
  }

  const matched = (candidates || [])
    .sort((a, b) => b.slug.length - a.slug.length)
    .find((g) => slug.startsWith(g.slug));

  if (!matched) return null;

  const { data: fullGuest } = await db
    .from('guests')
    .select('*')
    .eq('id', matched.id)
    .maybeSingle();

  return (fullGuest as GuestItem | null) ?? null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const resolvedParams = await params;

  if (resolvedParams.slug === 'preview') {
    return {
      title: 'Pratinjau Undangan | Teater Dekik',
      robots: { index: false, follow: false },
    };
  }

  const guest = await findGuestBySlug(resolvedParams.slug);
  if (!guest) {
    return {
      title: 'Undangan Tidak Ditemukan',
      robots: { index: false, follow: false },
    };
  }

  return {
    title: `Undangan Spesial untuk ${guest.name} | Teater Dekik`,
    robots: { index: false, follow: false },
  };
}

export default async function GuestPage({ params, searchParams }: Props) {
  const resolvedParams = await params;
  const resolvedSearchParams = await searchParams;
  const slug = resolvedParams.slug;
  const eventIdParam = resolvedSearchParams.event as string;
  const db = getServerDbClient();

  // 1. Tangani Mode Pratinjau (Preview)
  if (slug === 'preview') {
    if (!eventIdParam) {
      return (
        <div className="min-h-screen bg-page text-content flex items-center justify-center p-6">
          <p className="text-danger font-cormorant text-2xl tracking-widest">
            PARAMETER EVENT TIDAK DITEMUKAN
          </p>
        </div>
      );
    }

    const { data: eventData } = await db.from('events').select('*').eq('id', eventIdParam).single();

    if (!eventData) {
      return (
        <div className="min-h-screen bg-page text-content flex items-center justify-center p-6">
          <p className="text-danger font-cormorant text-2xl tracking-widest">
            EVENT TIDAK DITEMUKAN
          </p>
        </div>
      );
    }

    const dummyGuest: GuestItem = {
      id: 'dummy',
      name: '[Nama Tamu Undangan]',
      slug: 'preview',
      category: 'Tamu Umum',
      gender: 'Laki-laki',
      invitation_method: 'whatsapp',
      status: 'pending',
    };

    const dummyInvitation = {
      id: 'dummy_inv',
      guest_id: 'dummy',
      event_id: eventIdParam,
      rsvp_status: 'pending',
      checked_in: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    let dummySignedToken: string | undefined;
    try {
      const secret = getQrSecret();
      dummySignedToken = signTicketPayload(
        {
          v: 1,
          t: 'vip',
          id: dummyInvitation.id,
          c: dummyGuest.slug,
          e: eventIdParam,
        },
        secret
      );
    } catch {}

    const dummyInvitationWithToken = {
      ...dummyInvitation,
      signed_qr_token: dummySignedToken,
    };

    const bucketUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/assets/${eventIdParam}`;

    return (
      <GuestClient
        guest={dummyGuest}
        invitation={dummyInvitationWithToken}
        event={eventData as EventItem}
        bucketUrl={bucketUrl}
        isPreview={true}
      />
    );
  }

  // 2. Tangani Mode Undangan Sungguhan
  const guest = await findGuestBySlug(slug);
  if (!guest) notFound();

  let targetEventId: string | null = null;
  const eventSlugPart = slug.substring(guest.slug.length).replace(/^-/, '');

  if (eventSlugPart) {
    const { data: events } = await supabase.from('events').select('id, title, slug');
    if (events) {
      const targetEvent = events.find(
        (e) => e.slug === eventSlugPart || getEventSlug(e.title) === eventSlugPart
      );
      if (targetEvent) targetEventId = targetEvent.id;
    }
  }

  let query = db.from('invitations').select('*, events(*)').eq('guest_id', guest.id);

  if (targetEventId) {
    query = query.eq('event_id', targetEventId);
  } else {
    query = query.order('created_at', { ascending: false }).limit(1);
  }

  const { data: invitations } = await query;
  const targetInvitation = invitations?.[0];

  if (!targetInvitation) {
    return (
      <div className="min-h-screen bg-page text-content flex items-center justify-center p-6 text-center font-sans relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] bg-primary-soft rounded-pill blur-[100px] pointer-events-none" />
        <div className="relative z-10 max-w-md w-full p-8 rounded-panel mac-glass-elevated shadow-elevated">
          <h1 className="text-2xl font-bold font-cormorant mb-3 text-content">Halo, {guest.name}</h1>
          <p className="text-content-muted text-sm leading-relaxed mb-6">
            Undangan pementasan ini tidak ditemukan atau belum tersedia.
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-control bg-primary hover:bg-primary-strong text-primary-foreground text-sm font-semibold transition-all duration-200 shadow-primary"
          >
            Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const bucketUrl = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/assets/${targetInvitation.event_id}`;

  let signedQrToken: string | undefined;
  try {
    const secret = getQrSecret();
    signedQrToken = signTicketPayload(
      {
        v: 1,
        t: 'vip',
        id: targetInvitation.id,
        c: guest.slug,
        e: targetInvitation.event_id,
      },
      secret
    );
  } catch (err) {
    console.error('[GuestPage] QR secret unavailable:', err);
  }

  const invitationWithToken = {
    ...targetInvitation,
    signed_qr_token: signedQrToken,
  };

  return (
    <GuestClient
      guest={guest}
      invitation={invitationWithToken}
      event={targetInvitation.events}
      bucketUrl={bucketUrl}
      isPreview={false}
    />
  );
}
