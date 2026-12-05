'use client';

import {
  CalendarDays,
  Edit2,
  Eye,
  Image as ImageIcon,
  Map,
  MapPin,
  MoreVertical,
  Palette,
  Trash2,
} from 'lucide-react';
import { Youtube } from '@/app/components/icons/SocialIcons';
import {
  AdminDataTable,
  AdminEmptyState,
  type AdminDataColumn,
} from '@/app/admin/_components';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getEventPosterUrl } from '@/lib/assets';
import {
  formatEventAdminDateTime,
  getReferenceTimestamp,
  isPublicEventCompleted,
} from '@/lib/public-events';
import type { EventItem } from '@/lib/types';

interface EventsListProps {
  events: EventItem[];
  loading?: boolean;
  posterVersion?: number;
  onEditEvent: (ev: EventItem) => void;
  onDeleteEvent: (id: string) => void;
  onManageAssets?: (ev: EventItem) => void;
  onAddEvent?: () => void;
}

export function EventsList({
  events,
  loading = false,
  posterVersion,
  onEditEvent,
  onDeleteEvent,
  onManageAssets,
  onAddEvent,
}: EventsListProps) {
  const referenceTime = getReferenceTimestamp();
  const orderedEvents = [...events].sort((a, b) => {
    const aTime = a.date ? Date.parse(a.date) : NaN;
    const bTime = b.date ? Date.parse(b.date) : NaN;
    const safeA = Number.isFinite(aTime) ? aTime : 0;
    const safeB = Number.isFinite(bTime) ? bTime : 0;
    return safeB - safeA;
  });

  const renderPosterThumb = (ev: EventItem) => {
    const src = getEventPosterUrl(ev.id, posterVersion);
    return (
      <div className="relative w-10 aspect-[9/16] shrink-0 overflow-hidden rounded border bg-muted flex items-center justify-center">
        <ImageIcon className="size-3.5 text-muted-foreground/50" />
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt={`Poster ${ev.title}`}
            className="absolute inset-0 h-full w-full object-cover"
            onError={(e) => {
              e.currentTarget.style.display = 'none';
            }}
          />
        )}
      </div>
    );
  };

  const renderStatusText = (ev: EventItem) => {
    const completed = isPublicEventCompleted(ev, referenceTime);
    return (
      <span
        className={`inline-flex items-center gap-2 text-xs font-medium whitespace-nowrap ${
          completed ? 'text-success' : 'text-primary-content'
        }`}
      >
        <span
          aria-hidden="true"
          className={`size-1.5 rounded-full ${
            completed ? 'bg-success' : 'bg-primary'
          }`}
        />
        <span>{completed ? 'Sudah Selesai' : 'Akan Dimulai'}</span>
      </span>
    );
  };

  const renderActionMenu = (ev: EventItem) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Menu aksi untuk ${ev.title}`}
          className="cursor-pointer"
        >
          <MoreVertical className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => onEditEvent(ev)} className="cursor-pointer">
          <Edit2 />
          <span>Edit Info</span>
        </DropdownMenuItem>
        {onManageAssets && (
          <DropdownMenuItem onClick={() => onManageAssets(ev)} className="cursor-pointer">
            <Palette />
            <span>Aset &amp; Tim Pentas</span>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem
          onClick={() => window.open(`/undangan/preview?event=${ev.id}`, '_blank', 'noopener,noreferrer')}
          className="cursor-pointer"
        >
          <Eye />
          <span>Preview Undangan</span>
        </DropdownMenuItem>
        {ev.gmaps_url && (
          <DropdownMenuItem asChild className="cursor-pointer">
            <a href={ev.gmaps_url} target="_blank" rel="noreferrer">
              <Map />
              <span>Buka Maps</span>
            </a>
          </DropdownMenuItem>
        )}
        {ev.youtube_url && (
          <DropdownMenuItem asChild className="cursor-pointer">
            <a href={ev.youtube_url} target="_blank" rel="noreferrer">
              <Youtube />
              <span>Rekaman Video</span>
            </a>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onDeleteEvent(ev.id)}
          className="cursor-pointer"
        >
          <Trash2 />
          <span>Hapus</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  const columns: AdminDataColumn<EventItem>[] = [
    {
      id: 'title',
      header: 'Nama Pementasan',
      headClassName: 'px-6',
      cellClassName: 'px-6 py-4 whitespace-normal',
      cell: (ev) => (
        <div className="flex items-start gap-3">
          {renderPosterThumb(ev)}
          <div className="min-w-0">
            <p className="font-medium text-foreground text-base font-cormorant tracking-wide leading-snug">
              {ev.title}
            </p>
            {(ev.creator || ev.director) && (
              <p className="text-xs text-muted-foreground mt-0.5 truncate max-w-[320px]">
                {[
                  ev.creator ? `Karya: ${ev.creator}` : null,
                  ev.director ? `Sutradara: ${ev.director}` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
            {ev.location && (
              <p className="inline-flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <MapPin className="size-3 shrink-0" />
                <span className="truncate max-w-[280px]">{ev.location}</span>
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'date',
      header: 'Tanggal Pementasan',
      headClassName: 'px-6',
      cellClassName: 'px-6 py-4',
      cell: (ev) => (
        <div className="space-y-0.5 text-xs sm:text-sm">
          <span className="tabular-nums text-foreground block">
            {formatEventAdminDateTime(ev.date, ev.status)}
          </span>
          {ev.end_date && ev.status !== 'completed' && (
            <span className="text-[11px] text-muted-foreground block tabular-nums">
              s.d. {formatEventAdminDateTime(ev.end_date, ev.status)}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'status',
      header: 'Status Pementasan',
      headClassName: 'px-6',
      cellClassName: 'px-6 py-4',
      cell: (ev) => renderStatusText(ev),
    },
    {
      id: 'actions',
      header: 'Aksi',
      headClassName: 'px-6 text-right',
      cellClassName: 'px-6 py-4 text-right',
      cell: (ev) => <div className="flex justify-end">{renderActionMenu(ev)}</div>,
    },
  ];

  return (
    <AdminDataTable
      data={orderedEvents}
      columns={columns}
      keyExtractor={(ev) => ev.id}
      loading={loading}
      loadingText="Memuat jadwal pementasan..."
      emptyState={
        <div className="p-4 sm:p-6">
          <AdminEmptyState
            icon={CalendarDays}
            title="Belum Ada Jadwal Pementasan"
            description="Tambahkan pementasan baru atau arsip pertunjukan untuk otomatis mencatat ke Linimasa Sejarah, tiket, dan daftar tamu."
            actionLabel={onAddEvent ? 'Tambah Pementasan' : undefined}
            onAction={onAddEvent}
          />
        </div>
      }
      renderMobileCard={(ev) => (
        <div className="flex flex-col gap-3 p-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-start gap-3 min-w-0">
              {renderPosterThumb(ev)}
              <div className="min-w-0">
                <p className="font-medium text-foreground text-base font-cormorant tracking-wide leading-tight">
                  {ev.title}
                </p>
                {(ev.creator || ev.director) && (
                  <p className="text-xs text-muted-foreground mt-0.5 truncate">
                    {[
                      ev.creator ? `Karya: ${ev.creator}` : null,
                      ev.director ? `Sutradara: ${ev.director}` : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                )}
              </div>
            </div>
            {renderActionMenu(ev)}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="size-3.5 shrink-0" />
              <span className="tabular-nums text-foreground">
                {formatEventAdminDateTime(ev.date, ev.status)}
              </span>
            </div>
            {renderStatusText(ev)}
          </div>

          {ev.location && (
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0" />
              <span className="truncate">{ev.location}</span>
            </div>
          )}
        </div>
      )}
    />
  );
}
