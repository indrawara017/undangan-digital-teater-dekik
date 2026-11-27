'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { UploadCloud } from 'lucide-react';
import { toast } from 'sonner';
import { getSpotifyEmbedUrl } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import type { EventItem } from '@/lib/types';

interface DesignAudioAssetsProps {
  selectedEvent?: EventItem;
  fetchData: () => void;
}

export function DesignAudioAssets({ selectedEvent, fetchData }: DesignAudioAssetsProps) {
  const [uploadingAudio, setUploadingAudio] = useState<boolean>(false);
  const [cacheBust, setCacheBust] = useState<number>(0);
  const [spotifyInput, setSpotifyInput] = useState<string>(selectedEvent?.spotify_url || '');
  const [savingSpotify, setSavingSpotify] = useState<boolean>(false);

  const selectedEventId = selectedEvent?.id;
  const isAudioEnabled = selectedEvent?.is_audio_enabled !== false;
  const spotifyEmbed = getSpotifyEmbedUrl(spotifyInput);

  const handleSaveSpotify = async () => {
    if (!selectedEventId) return;
    setSavingSpotify(true);
    try {
      const { error } = await supabase
        .from('events')
        .update({ spotify_url: spotifyInput.trim() || null })
        .eq('id', selectedEventId);
      if (error) throw error;
      toast.success('Tautan Spotify pementasan berhasil disimpan!');
      void revalidatePublicContent();
      fetchData();
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan Spotify: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSavingSpotify(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedEventId) return;

    if (file.size > 8 * 1024 * 1024) {
      toast.error('Ukuran file audio maksimal 8MB.');
      return;
    }

    setUploadingAudio(true);
    const filePath = `${selectedEventId}/music.mp3`;
    const { error } = await supabase.storage.from('assets').upload(filePath, file, {
      upsert: true,
      cacheControl: '3600',
    });

    if (error) {
      toast.error('Gagal mengunggah file audio: ' + error.message);
    } else {
      setCacheBust((c) => c + 1);
      toast.success('Soundtrack musik berhasil diperbarui!');
      void revalidatePublicContent();
      fetchData();
    }
    setUploadingAudio(false);
  };

  const handleToggleAudio = async (nextStatus: boolean) => {
    if (!selectedEventId) return;
    const { error } = await supabase
      .from('events')
      .update({ is_audio_enabled: nextStatus })
      .eq('id', selectedEventId);

    if (error) {
      toast.error('Gagal mengubah status musik: ' + error.message);
    } else {
      toast.success(`Soundtrack pementasan ${nextStatus ? 'diaktifkan' : 'dinonaktifkan'}.`);
      void revalidatePublicContent();
      fetchData();
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-5 pt-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1 min-w-0">
            <div className="flex items-center gap-2.5 rounded-lg border bg-muted/30 px-3 py-2 shrink-0">
              <Switch
                id="audio-enabled-switch"
                checked={isAudioEnabled}
                onCheckedChange={handleToggleAudio}
              />
              <Label htmlFor="audio-enabled-switch" className="text-xs font-medium cursor-pointer">
                {isAudioEnabled ? 'Musik Aktif' : 'Musik Nonaktif'}
              </Label>
            </div>

            <div
              className={`flex-1 min-w-0 transition-opacity ${
                !isAudioEnabled ? 'opacity-40 pointer-events-none' : ''
              }`}
            >
              <audio
                key={cacheBust}
                src={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/assets/${selectedEventId}/music.mp3?t=${cacheBust}`}
                className="w-full h-10 rounded-lg"
                controls
                controlsList="nodownload noplaybackrate"
              />
            </div>
          </div>

          <div className="shrink-0">
            <input
              type="file"
              id="audio-upload-input"
              accept="audio/mpeg, audio/wav, audio/mp3"
              onChange={handleFileUpload}
              disabled={uploadingAudio || !isAudioEnabled}
              className="sr-only"
              title="Unggah Lagu Baru"
            />
            <Button variant="outline" asChild className="w-full sm:w-auto cursor-pointer">
              <label htmlFor="audio-upload-input">
                <UploadCloud className="text-primary-content" />
                <span>{uploadingAudio ? 'Mengunggah...' : 'Ganti Audio MP3'}</span>
              </label>
            </Button>
          </div>
        </div>

        <Separator />

        <div className="flex flex-col gap-3">
          <div>
            <span className="text-xs font-semibold text-foreground tracking-wide">
              Album / Soundtrack Spotify Pementasan
            </span>
            <p className="text-micro text-muted-foreground mt-0.5">
              Tautkan album, lagu tema, atau playlist Spotify resmi untuk diputar langsung di halaman detail pementasan.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <Input
              type="url"
              placeholder="https://open.spotify.com/album/... atau track/..."
              value={spotifyInput}
              onChange={(e) => setSpotifyInput(e.target.value)}
              className="flex-1"
            />
            <Button
              type="button"
              onClick={handleSaveSpotify}
              disabled={savingSpotify}
              className="shrink-0 cursor-pointer"
            >
              {savingSpotify ? 'Menyimpan...' : 'Simpan Spotify'}
            </Button>
          </div>

          {spotifyEmbed && (
            <div className="mt-1 rounded-lg overflow-hidden border bg-muted/20">
              <iframe
                src={spotifyEmbed}
                width="100%"
                height="80"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="rounded-lg"
              />
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
