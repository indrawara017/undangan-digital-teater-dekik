'use client';

import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { slugifyText } from '@/lib/assets';

export interface EventFormState {
  title: string;
  slug?: string;
  creator: string;
  date: string;
  location: string;
  description: string;
  gmaps_url: string;
  youtube_url?: string;
  spotify_url?: string;
}

interface EventsAddProps {
  isOpen: boolean;
  onClose: () => void;
  eventForm: EventFormState;
  setEventForm: (form: EventFormState) => void;
  isEditing: boolean;
  onSave: (e: React.FormEvent) => void;
}

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = [
  '00',
  '05',
  '10',
  '15',
  '20',
  '25',
  '30',
  '35',
  '40',
  '45',
  '50',
  '55',
];

export function EventsAdd({
  isOpen,
  onClose,
  eventForm,
  setEventForm,
  isEditing,
  onSave,
}: EventsAddProps) {
  const currentHour = (() => {
    if (!eventForm.date) return '19';
    const d = new Date(eventForm.date);
    return isNaN(d.getTime()) ? '19' : String(d.getHours()).padStart(2, '0');
  })();

  const currentMinute = (() => {
    if (!eventForm.date) return '00';
    const d = new Date(eventForm.date);
    return isNaN(d.getTime()) ? '00' : String(d.getMinutes()).padStart(2, '0');
  })();

  const updateTime = (hours: number, minutes: number) => {
    const existing = eventForm.date ? new Date(eventForm.date) : new Date();
    if (isNaN(existing.getTime())) existing.setTime(new Date().getTime());
    existing.setHours(hours);
    existing.setMinutes(minutes);
    const tzOffset = existing.getTimezoneOffset() * 60000;
    const localISOTime = new Date(existing.getTime() - tzOffset)
      .toISOString()
      .slice(0, 16);
    setEventForm({ ...eventForm, date: localISOTime });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? 'Edit Jadwal Pementasan' : 'Tambah Pementasan Baru'}
          </DialogTitle>
          <DialogDescription>
            Lengkapi detail pementasan, waktu tampil, lokasi, dan tautan media terkait.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="event-title">Nama Pementasan</Label>
              <Input
                id="event-title"
                type="text"
                placeholder="Masukkan Nama Pementasan"
                value={eventForm.title}
                onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="event-creator">Karya (Penulis/Sutradara)</Label>
              <Input
                id="event-creator"
                type="text"
                placeholder="Masukkan Nama Penulis/Sutradara"
                value={eventForm.creator}
                onChange={(e) => setEventForm({ ...eventForm, creator: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-slug">Slug URL Pementasan (Opsional)</Label>
            <Input
              id="event-slug"
              type="text"
              placeholder={slugifyText(eventForm.title) || 'otomatis-dari-nama-pementasan'}
              value={eventForm.slug || ''}
              onChange={(e) =>
                setEventForm({
                  ...eventForm,
                  slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                })
              }
            />
            <p className="text-micro text-muted-foreground">
              {isEditing
                ? 'Disarankan mempertahankan slug lama agar tautan pementasan & undangan digital tetap valid.'
                : 'Biarkan kosong untuk membuat slug otomatis dari nama pementasan.'}
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>Tanggal &amp; Waktu</Label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <div className="flex-1">
                <DatePicker
                  selected={(() => {
                    if (!eventForm.date) return null;
                    const d = new Date(eventForm.date);
                    return isNaN(d.getTime()) ? null : d;
                  })()}
                  onChange={(date: Date | null) => {
                    if (date) {
                      const existing = eventForm.date ? new Date(eventForm.date) : new Date();
                      if (isNaN(existing.getTime())) existing.setTime(new Date().getTime());
                      date.setHours(existing.getHours());
                      date.setMinutes(existing.getMinutes());
                      const tzOffset = date.getTimezoneOffset() * 60000;
                      const localISOTime = new Date(date.getTime() - tzOffset)
                        .toISOString()
                        .slice(0, 16);
                      setEventForm({ ...eventForm, date: localISOTime });
                    }
                  }}
                  withPortal
                  dateFormat="dd MMM yyyy"
                  placeholderText="1. Pilih Tanggal"
                  className="flex h-8 w-full rounded-lg border border-input bg-transparent px-3 py-1.5 text-sm text-center text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/50 cursor-pointer"
                />
              </div>
              <div className="flex-1 flex gap-2 items-center">
                <Select
                  value={currentHour}
                  onValueChange={(val) => updateTime(parseInt(val, 10), parseInt(currentMinute, 10))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {HOURS.map((val) => (
                        <SelectItem key={val} value={val}>
                          {val}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <span className="text-muted-foreground font-bold">:</span>
                <Select
                  value={currentMinute}
                  onValueChange={(val) => updateTime(parseInt(currentHour, 10), parseInt(val, 10))}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {MINUTES.map((val) => (
                        <SelectItem key={val} value={val}>
                          {val}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-location">Lokasi (Teks)</Label>
            <Input
              id="event-location"
              type="text"
              placeholder="Masukkan Lokasi Pementasan"
              value={eventForm.location}
              onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-gmaps">Link Google Maps (Sematkan Peta / Embed)</Label>
            <Input
              id="event-gmaps"
              type="text"
              placeholder="Masukkan Link Google Maps (Sematkan Peta)"
              value={eventForm.gmaps_url}
              onChange={(e) => {
                let val = e.target.value;
                const iframeMatch = val.match(/src="([^"]+)"/);
                if (iframeMatch) val = iframeMatch[1];
                setEventForm({ ...eventForm, gmaps_url: val });
              }}
            />
            <p className="text-micro text-muted-foreground">
              Buka Google Maps &gt; Bagikan &gt; Sematkan Peta (Embed a map) &gt; Salin HTML. Anda bisa langsung mem-paste kode HTML tersebut di sini.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="event-youtube">Link Rekaman YouTube (Opsional)</Label>
              <Input
                id="event-youtube"
                type="url"
                placeholder="https://youtube.com/..."
                value={eventForm.youtube_url || ''}
                onChange={(e) => setEventForm({ ...eventForm, youtube_url: e.target.value })}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="event-spotify">Link Spotify (Opsional)</Label>
              <Input
                id="event-spotify"
                type="url"
                placeholder="https://open.spotify.com/..."
                value={eventForm.spotify_url || ''}
                onChange={(e) => setEventForm({ ...eventForm, spotify_url: e.target.value })}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="event-description">Sinopsis Pementasan</Label>
            <Textarea
              id="event-description"
              placeholder="Ceritakan gambaran singkat tentang pementasan ini..."
              value={eventForm.description}
              onChange={(e) => setEventForm({ ...eventForm, description: e.target.value })}
              className="min-h-[100px]"
            />
          </div>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" className="cursor-pointer">
              {isEditing ? 'Simpan Perubahan' : 'Tambah Pementasan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
