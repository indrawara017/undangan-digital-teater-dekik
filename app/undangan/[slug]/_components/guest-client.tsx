'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { OptimizedImage } from '@/components/ui/optimized-image';

const FloatingAudioPlayer = dynamic(
  () => import('@/app/components/FloatingAudioPlayer').then((m) => m.FloatingAudioPlayer),
  { ssr: false },
);

import type { GlobalConfig } from '@/lib/config';
import { extractStorageTimestamp, findEventAssetFile } from '@/lib/assets';
import { formatEventAdminDateTime } from '@/lib/public-events';
import type { EventItem, GuestItem, InvitationItem, StorageFileItem } from '@/lib/types';

interface AssignedCastItem {
  memberId?: string;
  id?: string;
  name: string;
  role: string;
  photoUrl: string;
}

import {
  TeaterSubtleTypingLoader,
  HeroSection,
  SynopsisSection,
  TicketSection,
  CastSection,
  LocationSection,
  RsvpSection,
  FooterSection
} from './';

export default function GuestClient({ 
  guest, 
  invitation, 
  event: eventData, 
  bucketUrl,
  isPreview = false
}: { 
  guest: GuestItem, 
  invitation: InvitationItem, 
  event: EventItem, 
  bucketUrl: string,
  isPreview?: boolean
}) {
  const [sponsors, setSponsors] = useState<StorageFileItem[]>([]);
  const [logos, setLogos] = useState<StorageFileItem[]>([]);
  const [config, setConfig] = useState<Partial<GlobalConfig>>({ showSponsors: true, instagram: '', youtube: '', tiktok: '' });
  const [loading, setLoading] = useState(true);
  const [ticketError, setTicketError] = useState(false);
  const [audioTimestamp] = useState(() => Date.now());
  const [isCoverOpened, setIsCoverOpened] = useState(false);
  const [wantsMusic, setWantsMusic] = useState(false);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);
  
  const [rsvpStatus, setRsvpStatus] = useState(invitation?.rsvp_status || null);
  const [isChangingRsvp, setIsChangingRsvp] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const isCheckedIn = !!invitation?.checked_in;
  const [cast, setCast] = useState<StorageFileItem[]>([]);
  const [assignedCast, setAssignedCast] = useState<AssignedCastItem[]>([]);
  const [resolvedAssets, setResolvedAssets] = useState<{
    bgUrl: string;
    posterUrl: string;
    ticketUrl: string;
  }>({ bgUrl: '', posterUrl: '', ticketUrl: '' });

  const getAssetUrl = (fileName: string) => {
    return `${bucketUrl}/${fileName}`;
  };

  const handleRSVP = async (status: 'attending' | 'declined') => {
    if (isPreview) return; // Disable RSVP in preview mode

    setIsUpdating(true);
    setRsvpError(null);
    try {
      const res = await fetch('/api/rsvp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invitationId: invitation.id,
          guestId: guest.id,
          status,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        error?: string;
      };
      if (res.ok && json.success) {
        setRsvpStatus(status);
        setIsChangingRsvp(false);
      } else {
        setRsvpError(
          json.message ||
            json.error ||
            'Gagal menyimpan konfirmasi kehadiran. Silakan coba lagi.',
        );
      }
    } catch (err) {
      console.error('RSVP update error:', err);
      setRsvpError('Koneksi terganggu saat menyimpan RSVP. Silakan coba lagi.');
    } finally {
      setIsUpdating(false);
    }
  };

  const formatIndonesianDate = (dateString: string) =>
    formatEventAdminDateTime(dateString, eventData?.status);

  useEffect(() => {
    let active = true;
    const minIntroDelay = new Promise<void>((resolve) => {
      setTimeout(resolve, 900);
    });

    const fetchAdditionalData = async () => {
      const eventId = eventData.id;

      const [
        rootAssetsRes,
        sponsorRes,
        logoRes,
        castRes,
        dbCastRes,
        eventCastRes,
        configRes,
      ] = await Promise.allSettled([
        supabase.storage.from('assets').list(eventId),
        supabase.storage.from('assets').list(`${eventId}/sponsors`),
        supabase.storage.from('assets').list(`${eventId}/logos`),
        supabase.storage.from('assets').list(`${eventId}/cast`),
        supabase
          .from('event_cast')
          .select('role, sort_order, members(id, name, photo_url)')
          .eq('event_id', eventId)
          .order('sort_order', { ascending: true }),
        supabase.storage.from('assets').download(`${eventId}/event_cast.json`),
        supabase.storage.from('assets').download('global/config.json'),
        minIntroDelay,
      ]);

      if (!active) return;

      let nextBgUrl = '';
      let nextPosterUrl = '';
      let nextTicketUrl = '';
      if (rootAssetsRes.status === 'fulfilled' && rootAssetsRes.value.data) {
        const rootFiles = rootAssetsRes.value.data;
        const buildVerifiedUrl = (canonicalFileName: string) => {
          const matched = findEventAssetFile(rootFiles, canonicalFileName);
          if (!matched) return '';
          const ts = extractStorageTimestamp(matched);
          return `${bucketUrl}/${matched.name}${ts ? `?t=${ts}` : ''}`;
        };
        nextBgUrl = buildVerifiedUrl('background.jpg');
        nextPosterUrl = buildVerifiedUrl('design.jpg');
        nextTicketUrl = buildVerifiedUrl('ticket.jpg');
      }
      setResolvedAssets({
        bgUrl: nextBgUrl,
        posterUrl: nextPosterUrl,
        ticketUrl: nextTicketUrl,
      });

      if (sponsorRes.status === 'fulfilled' && sponsorRes.value.data) {
        let fetched = sponsorRes.value.data.filter(
          (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
        );
        if (fetched.length === 4 || fetched.length === 5) {
          fetched = [...fetched, ...fetched];
        }
        setSponsors(fetched);
      }

      if (logoRes.status === 'fulfilled' && logoRes.value.data) {
        setLogos(
          logoRes.value.data.filter(
            (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
          )
        );
      }

      if (castRes.status === 'fulfilled' && castRes.value.data) {
        setCast(
          castRes.value.data.filter(
            (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
          )
        );
      }

      const dbCastRows =
        dbCastRes.status === 'fulfilled' && Array.isArray(dbCastRes.value.data)
          ? dbCastRes.value.data
          : [];

      if (dbCastRows.length > 0) {
        const relationalCast: AssignedCastItem[] = dbCastRows
          .map((row: { role: string; members: unknown }): AssignedCastItem | null => {
            const m = (Array.isArray(row.members) ? row.members[0] : row.members) as {
              id: string;
              name: string;
              photo_url?: string | null;
            } | null;
            if (!m) return null;
            return {
              memberId: m.id,
              name: m.name,
              role: row.role,
              photoUrl: m.photo_url || '',
            };
          })
          .filter((item): item is AssignedCastItem => item !== null);

        if (relationalCast.length > 0 && active) {
          setAssignedCast(relationalCast);
        }
      } else if (eventCastRes.status === 'fulfilled' && eventCastRes.value.data) {
        try {
          const castList = JSON.parse(await eventCastRes.value.data.text()) as AssignedCastItem[];
          if (active) setAssignedCast(castList);
        } catch {}
      }

      if (configRes.status === 'fulfilled' && configRes.value.data) {
        try {
          const text = await configRes.value.data.text();
          if (active) setConfig(JSON.parse(text));
        } catch {}
      }

      if (active) setLoading(false);
    };

    fetchAdditionalData();
    return () => {
      active = false;
    };
  }, [eventData.id, bucketUrl]);

  if (!eventData && !loading) {
    return (
      <div className="min-h-dvh bg-page flex items-center justify-center text-content">
        <p className="font-cormorant text-2xl text-danger tracking-widest">PEMENTASAN TIDAK DITEMUKAN</p>
      </div>
    );
  }

  const { bgUrl, posterUrl, ticketUrl } = resolvedAssets;

  // Welcome / Cover Screen with smooth AnimatePresence transition from Loader
  if (loading || !isCoverOpened) {
    return (
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="loader"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            className="fixed inset-0 z-50"
          >
            <TeaterSubtleTypingLoader />
          </motion.div>
        ) : (
          <motion.div 
            key="cover"
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-page text-content overflow-hidden p-6"
          >
            {isPreview && (
              <div className="fixed top-6 left-6 z-[60] mac-glass border-line-strong text-content text-nano uppercase tracking-widest px-4 py-2 rounded-pill">
                Mode Preview
              </div>
            )}
            
            <div className="absolute inset-0 z-0">
              {bgUrl && (
                <OptimizedImage
                  src={bgUrl}
                  alt="Theater Event Background"
                  fill
                  priority
                  sizes="100vw"
                  className="object-cover opacity-65 scale-105 transition-all duration-1000"
                  onError={(e) => {
                    e.currentTarget.style.opacity = '0.25';
                  }}
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-page via-page/60 to-page/75" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_0%,var(--app-backdrop)_100%)] pointer-events-none" />
            </div>

            <div className="relative z-10 flex flex-col items-center text-center max-w-md w-full my-auto py-10 space-y-10 sm:space-y-12">
              {logos.length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: -15 }} 
                  animate={{ opacity: 1, y: 0 }} 
                  transition={{ delay: 0.1, duration: 0.8 }}
                  className="flex flex-wrap items-center justify-center gap-4 mb-2"
                >
                  {logos.map((logo) => (
                    <OptimizedImage
                      key={logo.name}
                      src={getAssetUrl(`logos/${logo.name}`)}
                      alt="Logo"
                      width={150}
                      height={56}
                      sizes="150px"
                      style={{ width: 'auto' }}
                      className="h-10 sm:h-14 w-auto max-w-[150px] object-contain drop-shadow-[0_0_12px_var(--app-border-strong)]"
                    />
                  ))}
                </motion.div>
              )}

              <motion.div
                initial={{ opacity: 0, y: 20, filter: 'blur(8px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ delay: 0.2, duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-3"
              >
                <p className="text-micro sm:text-xs uppercase tracking-[0.3em] text-content-muted font-medium">
                  Undangan Resmi · Teater Dekik
                </p>
                <h1 className="font-cormorant text-4xl sm:text-5xl md:text-6xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-content to-primary-content tracking-wide drop-shadow-md leading-tight">
                  {eventData.title}
                </h1>
              </motion.div>

              <motion.div 
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.7 }}
                className="flex flex-col w-full sm:w-auto gap-3 pt-2"
              >
                <button 
                  onClick={() => {
                    setWantsMusic(eventData?.is_audio_enabled !== false);
                    setIsCoverOpened(true);
                  }}
                  className="px-9 py-4 bg-inverse hover:bg-inverse-hover text-inverse-foreground text-xs uppercase tracking-[0.2em] font-bold rounded-pill transition-all duration-300 shadow-elevated hover:scale-[1.02] flex items-center justify-center gap-2.5 active:scale-95"
                >
                  {eventData?.is_audio_enabled !== false ? (
                    <>
                      <svg className="w-4 h-4 text-inverse-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" /></svg>
                      Buka & Putar Musik
                    </>
                  ) : (
                    <>
                      <svg className="w-4 h-4 text-inverse-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>
                      Buka Undangan
                    </>
                  )}
                </button>
                {eventData?.is_audio_enabled !== false && (
                  <button 
                    onClick={() => {
                      setWantsMusic(false);
                      setIsCoverOpened(true);
                    }}
                    className="px-9 py-3.5 bg-transparent border border-line-strong text-content-secondary text-xs uppercase tracking-[0.2em] font-medium rounded-pill hover:bg-glass-hover hover:text-content transition-all duration-300 flex items-center justify-center gap-2.5"
                  >
                    <svg className="w-4 h-4 opacity-60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" /></svg>
                    Buka Tanpa Musik
                  </button>
                )}
              </motion.div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
    <div className="bg-stage-noir text-content min-h-dvh selection:bg-primary-soft relative overflow-x-clip">
      <div className="relative mx-auto w-full max-w-[480px] min-h-dvh bg-page md:border-x md:border-line-subtle md:shadow-elevated">
      
      {wantsMusic && (
        <FloatingAudioPlayer 
          audioUrl={getAssetUrl('music.mp3?t=' + audioTimestamp)} 
          autoPlay={true} 
        />
      )}

      {isPreview && (
        <div className="fixed top-6 left-6 z-[60] mac-glass border-line-strong text-content text-nano uppercase tracking-widest px-4 py-2 rounded-pill">
          Mode Preview
        </div>
      )}

      <div className="relative z-10">
        
        <HeroSection 
          bgUrl={bgUrl}
          logos={logos}
          getAssetUrl={getAssetUrl}
          eventData={eventData}
          guest={guest}
          formatIndonesianDate={formatIndonesianDate}
        />

        {config.showSynopsis !== false && (
          <SynopsisSection 
            eventData={eventData} 
            getAssetUrl={getAssetUrl} 
            posterUrl={posterUrl}
            setZoomedImage={setZoomedImage} 
          />
        )}

        {config.showTicketPamflet !== false && (
          <TicketSection 
            ticketUrl={ticketUrl}
            setZoomedImage={setZoomedImage}
            ticketError={ticketError}
            setTicketError={setTicketError}
          />
        )}

        {config.showCast !== false && (
          <CastSection 
            assignedCast={assignedCast} 
            cast={cast} 
            getAssetUrl={getAssetUrl} 
            setZoomedImage={setZoomedImage} 
          />
        )}

        {config.showLocationMap !== false && (
          <LocationSection 
            eventData={eventData} 
            formatIndonesianDate={formatIndonesianDate} 
          />
        )}

        {config.showRSVP !== false && (
          <RsvpSection 
            isPreview={isPreview}
            rsvpStatus={rsvpStatus}
            isChangingRsvp={isChangingRsvp}
            setIsChangingRsvp={setIsChangingRsvp}
            isCheckedIn={isCheckedIn}
            guest={guest}
            eventData={eventData}
            invitation={invitation}
            handleRSVP={handleRSVP}
            isUpdating={isUpdating}
            rsvpError={rsvpError}
          />
        )}

        <FooterSection 
          sponsors={sponsors} 
          config={config} 
          getAssetUrl={getAssetUrl} 
        />

      </div>

      <AnimatePresence>
        {zoomedImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomedImage(null)}
            className="fixed inset-0 z-[100] bg-backdrop p-2 md:p-6 cursor-zoom-out backdrop-blur-lg overflow-auto flex items-center justify-center"
            style={{ touchAction: 'pan-x pan-y pinch-zoom' }}
          >
            <motion.div
              className="relative w-full h-full flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <motion.img
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                src={zoomedImage}
                alt="Zoomed"
                drag
                dragConstraints={{ left: -300, right: 300, top: -300, bottom: 300 }}
                dragElastic={0.5}
                className="max-w-full max-h-[90vh] object-contain rounded-compact shadow-elevated cursor-grab active:cursor-grabbing"
              />
            </motion.div>

            <button
              onClick={() => setZoomedImage(null)}
              className="fixed top-6 right-6 text-content-muted hover:text-content mac-control-surface hover:bg-glass-hover rounded-pill p-3 backdrop-blur-md transition-colors z-[101]"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      </div>
    </div>
    </MotionConfig>
  );
}
