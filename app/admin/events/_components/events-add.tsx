'use client';

import { useState } from 'react';
import { Plus, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { attachDefaultEventTime, extractEventDateOnly } from '@/lib/public-events';
import type { EventLifecycleStatus } from '@/lib/types';
import { DatePickerTime } from './date-picker-time';

export interface EventFormState {
  title: string;
  creator: string;
  director: string;
  status: EventLifecycleStatus;
  date: string;
  end_date: string;
  description: string;
  location: string;
  gmaps_url: string;
  youtube_url: string;
}

interface EventsAddProps {
  isOpen: boolean;
  onClose: () => void;
  eventForm: EventFormState;
  setEventForm: (form: EventFormState) => void;
  isEditing: boolean;
  onSave: (e: React.FormEvent) => void;
  saving?: boolean;
  validationError?: string | null;
  posterPreviewUrl?: string | null;
  onPosterFileChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

export function EventsAdd({
  isOpen,
  onClose,
  eventForm,
  setEventForm,
  isEditing,
  onSave,
  saving = false,
  validationError,
  posterPreviewUrl = null,
  onPosterFileChange,
}: EventsAddProps) {
  const [failedPreviewUrl, setFailedPreviewUrl] = useState<string | null>(null);
  const isCompleted = eventForm.status === 'completed';
  const showPosterImage = Boolean(posterPreviewUrl) && failedPreviewUrl !== posterPreviewUrl;

  const handleStatusChange = (nextStatus: EventLifecycleStatus) => {
    if (nextStatus === eventForm.status) return;

    if (nextStatus === 'completed') {
      setEventForm({
        ...eventForm,
        status: 'completed',
        date: extractEventDateOnly(eventForm.date),
        end_date: '',
      });
      return;
    }

    setEventForm({
      ...eventForm,
      status: 'upcoming',
      date: attachDefaultEventTime(eventForm.date, '19:30:00'),
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-3xl">
        <DialogHeader centered>
          <DialogTitle>
            {isEditing ? 'Edit Pementasan' : 'Tambah Pementasan'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="grid grid-cols-1 md:grid-cols-[170px_minmax(0,1fr)] gap-5 items-start">
            {/* Poster 9:16 */}
            <div className="flex flex-col items-center gap-2">
              <Label htmlFor="event-poster-input">Poster (9:16)</Label>
              <div className="relative w-32 md:w-full aspect-[9/16] overflow-hidden rounded-lg border border-dashed border-border bg-muted/20 flex items-center justify-center transition-colors hover:border-primary/60 group">
                <input
                  id="event-poster-input"
                  type="file"
                  accept="image/png, image/jpeg, image/webp"
                  onChange={(e) => {
                    setFailedPreviewUrl(null);
                    onPosterFileChange?.(e);
                  }}
                  aria-label="Unggah poster pementasan 9 banding 16"
                  className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0"
                />
                {showPosterImage && posterPreviewUrl ? (
                  <>
                    <img
                      src={posterPreviewUrl}
                      alt="Preview poster pementasan 9:16"
                      onError={() => setFailedPreviewUrl(posterPreviewUrl)}
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55 py-1 text-center text-[11px] font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 inline-flex items-center justify-center gap-1">
                      <UploadCloud className="size-3" />
                      Ganti
                    </span>
                  </>
                ) : (
                  <div className="flex flex-col items-center gap-1 text-muted-foreground group-hover:text-foreground">
                    <Plus className="size-4" />
                    <span className="text-[11px]">Poster</span>
                  </div>
                )}
              </div>
            </div>

            {/* Form Inputs */}
            <div className="space-y-3.5 min-w-0">
              <div className="space-y-1.5">
                <Label htmlFor="event-title">Nama Pementasan</Label>
                <Input
                  id="event-title"
                  type="text"
                  placeholder="Masukkan nama pementasan"
                  value={eventForm.title}
                  onChange={(e) => setEventForm({ ...eventForm, title: e.target.value })}
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="event-creator">Karya</Label>
                  <Input
                    id="event-creator"
                    type="text"
                    placeholder="Masukkan nama penulis karya"
                    value={eventForm.creator}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, creator: e.target.value })
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="event-director">Sutradara</Label>
                  <Input
                    id="event-director"
                    type="text"
                    placeholder="Masukkan nama sutradara"
                    value={eventForm.director}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, director: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-status">Status Pementasan</Label>
                <Select
                  value={eventForm.status}
                  onValueChange={(value) =>
                    handleStatusChange(value as EventLifecycleStatus)
                  }
                >
                  <SelectTrigger
                    id="event-status"
                    aria-label="Status Pementasan"
                    className="w-full cursor-pointer"
                  >
                    <SelectValue placeholder="Pilih status pementasan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="upcoming">Akan Dimulai</SelectItem>
                    <SelectItem value="completed">Sudah Selesai</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {isCompleted ? (
                <DatePickerTime
                  value={eventForm.date}
                  onChange={(date) => setEventForm({ ...eventForm, date })}
                  hideTime
                  dateLabel="Tanggal Pementasan"
                  placeholder="Pilih tanggal pelaksanaan"
                />
              ) : (
                <div className="space-y-3">
                  <DatePickerTime
                    value={eventForm.date}
                    onChange={(date) => setEventForm({ ...eventForm, date })}
                    defaultTime="19:30:00"
                    dateLabel="Tanggal Mulai"
                    timeLabel="Jam Mulai"
                    placeholder="Pilih tanggal mulai"
                  />
                  <DatePickerTime
                    value={eventForm.end_date}
                    onChange={(end_date) => setEventForm({ ...eventForm, end_date })}
                    hideTime
                    dateLabel="Tanggal Selesai (Opsional)"
                    dateInputId="end-date-picker-optional"
                    placeholder="Pilih tanggal selesai"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="event-location">Lokasi Pementasan</Label>
                <Input
                  id="event-location"
                  type="text"
                  placeholder="Masukkan lokasi pementasan"
                  value={eventForm.location}
                  onChange={(e) => setEventForm({ ...eventForm, location: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="event-gmaps">Google Maps</Label>
                  <Input
                    id="event-gmaps"
                    type="text"
                    placeholder="Masukkan tautan Google Maps"
                    value={eventForm.gmaps_url}
                    onChange={(e) => {
                      let val = e.target.value;
                      const iframeMatch = val.match(/src="([^"]+)"/);
                      if (iframeMatch) val = iframeMatch[1];
                      setEventForm({ ...eventForm, gmaps_url: val });
                    }}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="event-youtube">YouTube</Label>
                  <Input
                    id="event-youtube"
                    type="url"
                    placeholder="Masukkan tautan YouTube"
                    value={eventForm.youtube_url}
                    onChange={(e) =>
                      setEventForm({ ...eventForm, youtube_url: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="event-description">Sinopsis Cerita</Label>
                <Textarea
                  id="event-description"
                  rows={3}
                  placeholder="Masukkan sinopsis cerita"
                  value={eventForm.description}
                  onChange={(e) =>
                    setEventForm({ ...eventForm, description: e.target.value })
                  }
                  className="min-h-[76px] resize-none"
                />
              </div>

              {validationError && (
                <p
                  role="alert"
                  className="rounded-lg border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger"
                >
                  {validationError}
                </p>
              )}
            </div>
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={saving}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving} className="cursor-pointer">
              {saving ? 'Menyimpan...' : 'Simpan'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
