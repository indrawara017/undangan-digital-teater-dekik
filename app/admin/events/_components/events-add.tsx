'use client';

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
}: EventsAddProps) {
  const isCompleted = eventForm.status === 'completed';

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
      <DialogContent showCloseButton={false} className="sm:max-w-lg">
        <DialogHeader centered>
          <DialogTitle>
            {isEditing ? 'Edit Pementasan' : 'Tambah Pementasan'}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={onSave} className="flex min-h-0 flex-1 flex-col overflow-hidden">
          <DialogBody className="space-y-4">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                  <SelectItem value="upcoming">
                    Akan Dimulai
                  </SelectItem>
                  <SelectItem value="completed">
                    Sudah Selesai
                  </SelectItem>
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
              <Label htmlFor="event-description">Sinopsis Cerita</Label>
              <Textarea
                id="event-description"
                rows={3}
                placeholder="Masukkan sinopsis cerita"
                value={eventForm.description}
                onChange={(e) =>
                  setEventForm({ ...eventForm, description: e.target.value })
                }
                className="min-h-[84px]"
              />
            </div>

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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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

            {validationError && (
              <p
                role="alert"
                className="rounded-lg border border-danger-border bg-danger-soft px-3 py-2 text-xs text-danger"
              >
                {validationError}
              </p>
            )}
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
