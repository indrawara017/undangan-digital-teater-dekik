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
import { Textarea } from '@/components/ui/textarea';
import { DatePickerTime } from './date-picker-time';

export interface EventFormState {
  title: string;
  creator: string;
  director: string;
  date: string;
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
}

export function EventsAdd({
  isOpen,
  onClose,
  eventForm,
  setEventForm,
  isEditing,
  onSave,
}: EventsAddProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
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

            <DatePickerTime
              value={eventForm.date}
              onChange={(date) => setEventForm({ ...eventForm, date })}
            />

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
          </DialogBody>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="cursor-pointer"
            >
              Batal
            </Button>
            <Button type="submit" className="cursor-pointer">
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
