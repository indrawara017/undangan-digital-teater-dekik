'use client';

import { Edit2, Trash2, CalendarDays, MapPin, Map } from 'lucide-react';
import { Youtube } from '@/app/components/icons/SocialIcons';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminEmptyState } from '@/app/admin/_components';
import type { EventItem } from '@/lib/types';

interface EventsListProps {
  events: EventItem[];
  loading?: boolean;
  onEditEvent: (ev: EventItem) => void;
  onDeleteEvent: (id: string) => void;
  onAddEvent?: () => void;
}

export function EventsList({
  events,
  loading = false,
  onEditEvent,
  onDeleteEvent,
  onAddEvent,
}: EventsListProps) {
  const formatIndonesianDate = (dateString?: string | null) => {
    if (!dateString) return '-';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    const months = [
      'Januari',
      'Februari',
      'Maret',
      'April',
      'Mei',
      'Juni',
      'Juli',
      'Agustus',
      'September',
      'Oktober',
      'November',
      'Desember',
    ];
    return `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')} WIB`;
  };

  if (loading && events.length === 0) {
    return (
      <p className="p-8 text-xs text-muted-foreground text-center">
        Memuat jadwal pementasan...
      </p>
    );
  }

  if (events.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={CalendarDays}
          title="Belum Ada Jadwal Pementasan"
          description="Tambahkan pementasan perdana atau jadwal pertunjukan terbaru untuk mulai mengatur tiket, visual, dan daftar tamu."
          actionLabel={onAddEvent ? 'Tambah Pementasan' : undefined}
          onAction={onAddEvent}
        />
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:block">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="px-6 w-1/3 text-micro uppercase tracking-wider">
                Nama Pementasan
              </TableHead>
              <TableHead className="px-6 w-1/4 text-micro uppercase tracking-wider">
                Tanggal &amp; Waktu
              </TableHead>
              <TableHead className="px-6 w-1/4 text-micro uppercase tracking-wider">
                Lokasi &amp; Media
              </TableHead>
              <TableHead className="px-6 text-right text-micro uppercase tracking-wider">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {events.map((ev) => (
              <TableRow key={ev.id}>
                <TableCell className="px-6 py-4 whitespace-normal">
                  <p className="font-medium text-foreground text-base font-cormorant tracking-wide">
                    {ev.title}
                  </p>
                  {(ev.creator || ev.director) && (
                    <div className="text-xs text-muted-foreground mt-0.5 space-y-0.5">
                      {ev.creator && (
                        <p className="truncate max-w-[260px]">Karya: {ev.creator}</p>
                      )}
                      {ev.director && (
                        <p className="truncate max-w-[260px]">Sutradara: {ev.director}</p>
                      )}
                    </div>
                  )}
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="flex items-center gap-2 text-muted-foreground text-xs sm:text-sm">
                    <CalendarDays className="w-4 h-4 shrink-0 text-primary-content" />
                    <span className="tabular-nums text-foreground">
                      {formatIndonesianDate(ev.date)}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 text-xs sm:text-sm text-foreground">
                      <MapPin className="w-4 h-4 shrink-0 text-muted-foreground" />
                      <span className="truncate max-w-[220px]">
                        {ev.location || 'Lokasi belum diatur'}
                      </span>
                    </div>
                    {(ev.gmaps_url || ev.youtube_url) && (
                      <div className="flex flex-wrap items-center gap-1.5 ml-6">
                        {ev.gmaps_url && (
                          <a href={ev.gmaps_url} target="_blank" rel="noreferrer">
                            <Badge variant="outline" className="border-info-border bg-info-soft text-info">
                              <Map className="w-3 h-3" /> Maps
                            </Badge>
                          </a>
                        )}
                        {ev.youtube_url && (
                          <a href={ev.youtube_url} target="_blank" rel="noreferrer">
                            <Badge variant="destructive">
                              <Youtube className="w-3 h-3" /> Video
                            </Badge>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </TableCell>
                <TableCell className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onEditEvent(ev)}
                      className="cursor-pointer"
                    >
                      <Edit2 />
                      <span>Edit</span>
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => onDeleteEvent(ev.id)}
                      className="cursor-pointer"
                    >
                      <Trash2 />
                      <span>Hapus</span>
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden divide-y">
        {events.map((ev) => (
          <div key={ev.id} className="flex flex-col gap-3.5 p-4">
            <div>
              <p className="font-medium text-foreground text-lg font-cormorant tracking-wide leading-tight">
                {ev.title}
              </p>
              {(ev.creator || ev.director) && (
                <div className="text-xs text-muted-foreground mt-0.5 space-y-0.5">
                  {ev.creator && <p>Karya: {ev.creator}</p>}
                  {ev.director && <p>Sutradara: {ev.director}</p>}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 text-muted-foreground text-xs">
              <div className="flex items-start gap-2.5">
                <CalendarDays className="w-4 h-4 shrink-0 mt-0.5 text-primary-content" />
                <span className="leading-snug tabular-nums text-foreground">
                  {formatIndonesianDate(ev.date)}
                </span>
              </div>
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex flex-col gap-1.5 min-w-0">
                  <span className="leading-snug text-foreground">
                    {ev.location || 'Lokasi belum diatur'}
                  </span>
                  {(ev.gmaps_url || ev.youtube_url) && (
                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {ev.gmaps_url && (
                        <a href={ev.gmaps_url} target="_blank" rel="noreferrer">
                          <Badge variant="outline" className="border-info-border bg-info-soft text-info">
                            <Map className="w-3 h-3" /> Buka Maps
                          </Badge>
                        </a>
                      )}
                      {ev.youtube_url && (
                        <a href={ev.youtube_url} target="_blank" rel="noreferrer">
                          <Badge variant="destructive">
                            <Youtube className="w-3 h-3" /> Rekaman
                          </Badge>
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-3 border-t">
              <Button
                variant="outline"
                onClick={() => onEditEvent(ev)}
                className="flex-1 cursor-pointer"
              >
                <Edit2 />
                <span>Edit</span>
              </Button>
              <Button
                variant="destructive"
                onClick={() => onDeleteEvent(ev.id)}
                className="flex-1 cursor-pointer"
              >
                <Trash2 />
                <span>Hapus</span>
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
