'use client';

import { useState, useMemo } from 'react';
import dynamic from 'next/dynamic';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Camera,
  ShieldCheck,
  Users,
  ClipboardCheck,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const QRScannerModal = dynamic(
  () => import('@/app/components/QRScannerModal').then((m) => m.QRScannerModal),
  { ssr: false },
);
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AdminEmptyState,
  AdminSearchInput,
  AdminStatStrip,
} from '@/app/admin/_components';
import { supabase } from '@/lib/supabase';
import { submitTicketCheckIn } from '@/lib/checkin-client';
import type { EventItem, InvitationItem } from '@/lib/types';
import { ScanLogsPanel } from './scan-logs-panel';

export function RSVPView({
  events,
  invitations,
  selectedEventId,
  setSelectedEventId,
}: {
  events: EventItem[];
  invitations: InvitationItem[];
  selectedEventId: string;
  setSelectedEventId: (id: string) => void;
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scanRefreshKey, setScanRefreshKey] = useState(0);
  const [invitationOverrides, setInvitationOverrides] = useState<
    Record<string, Partial<InvitationItem>>
  >({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const localInvitations = useMemo(
    () =>
      invitations.map((inv) =>
        invitationOverrides[inv.id] ? { ...inv, ...invitationOverrides[inv.id] } : inv
      ),
    [invitations, invitationOverrides]
  );

  const currentEventInvitations = localInvitations.filter(
    (i) => i.event_id === selectedEventId
  );

  const filteredInvitations = currentEventInvitations.filter((inv) => {
    const matchStatus =
      filterStatus === 'Semua' ||
      (filterStatus === 'Sudah Check-in' && inv.checked_in) ||
      (filterStatus === 'Hadir' &&
        inv.rsvp_status === 'attending' &&
        !inv.checked_in) ||
      (filterStatus === 'Tidak Hadir' && inv.rsvp_status === 'declined') ||
      (filterStatus === 'Belum Respon' && !inv.rsvp_status);

    const matchSearch = inv.guests?.name
      ?.toLowerCase()
      .includes(searchQuery.toLowerCase());
    return matchStatus && matchSearch;
  });

  const handleCheckIn = async (scannedCode: string) => {
    const trimmed = (scannedCode || '').trim();
    const result = await submitTicketCheckIn(trimmed, selectedEventId);
    setScanRefreshKey((prev) => prev + 1);

    if (result.success && !result.alreadyCheckedIn) {
      const nowIso = new Date().toISOString();
      const matched = localInvitations.find(
        (item) => item.guests?.name === result.guestName || item.id === trimmed
      );
      if (matched) {
        setInvitationOverrides((prev) => ({
          ...prev,
          [matched.id]: {
            rsvp_status: 'attending',
            checked_in: true,
            checked_in_at: nowIso,
          },
        }));
      }
    }

    return result;
  };

  const handleManualToggleCheckIn = async (inv: InvitationItem) => {
    setUpdatingId(inv.id);
    const newCheckedInState = !inv.checked_in;
    const nowIso = newCheckedInState ? new Date().toISOString() : null;

    const updatePayload: Partial<InvitationItem> = {
      rsvp_status: newCheckedInState ? 'attending' : inv.rsvp_status,
      checked_in: newCheckedInState,
      checked_in_at: nowIso,
    };

    const { error } = await supabase
      .from('invitations')
      .update(updatePayload)
      .eq('id', inv.id);

    if (error) {
      console.error('Manual toggle error:', error);
      await supabase
        .from('invitations')
        .update({ rsvp_status: newCheckedInState ? 'attending' : inv.rsvp_status })
        .eq('id', inv.id);
    }

    setInvitationOverrides((prev) => ({
      ...prev,
      [inv.id]: updatePayload,
    }));
    setUpdatingId(null);
  };

  const getStatusBadge = (inv: InvitationItem) => {
    if (inv.checked_in) {
      return (
        <Badge variant="outline" className="border-success-border bg-success-soft text-success">
          <ShieldCheck /> Sudah Check-in
        </Badge>
      );
    }

    switch (inv.rsvp_status) {
      case 'attending':
        return (
          <Badge variant="outline" className="border-info-border bg-info-soft text-info">
            <CheckCircle2 /> Hadir
          </Badge>
        );
      case 'declined':
        return (
          <Badge variant="destructive">
            <XCircle /> Tidak Hadir
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-muted-foreground">
            <Clock /> Belum Respon
          </Badge>
        );
    }
  };

  const totalInvited = currentEventInvitations.length;
  const totalAttending = currentEventInvitations.filter(
    (i) => i.rsvp_status === 'attending'
  ).length;
  const totalCheckedIn = currentEventInvitations.filter((i) => i.checked_in).length;

  const statusOptions = [
    'Semua',
    'Sudah Check-in',
    'Hadir',
    'Tidak Hadir',
    'Belum Respon',
  ];

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik RSVP"
        items={[
          { label: 'Total Undangan', value: totalInvited, icon: Users },
          { label: 'Konfirmasi Hadir', value: totalAttending, icon: CheckCircle2 },
          { label: 'Sudah Check-In', value: totalCheckedIn, icon: ShieldCheck },
        ]}
      />

      <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari nama tamu RSVP..."
          ariaLabel="Cari nama tamu RSVP"
          clearLabel="Hapus pencarian"
        />

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {selectedEventId && (
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger
                className="w-[calc(50%-0.25rem)] sm:w-44"
                aria-label="Filter status RSVP"
              >
                <SelectValue placeholder="Semua Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {statusOptions.map((st) => (
                    <SelectItem key={st} value={st}>
                      {st === 'Semua' ? 'Semua Status' : st}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          )}

          <Select value={selectedEventId} onValueChange={setSelectedEventId}>
            <SelectTrigger
              className="w-[calc(50%-0.25rem)] sm:w-56"
              aria-label="Pilih pementasan RSVP"
            >
              <SelectValue placeholder="Pilih Pementasan..." />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {events.map((ev) => (
                  <SelectItem key={ev.id} value={ev.id}>
                    {ev.title}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>

          {selectedEventId && (
            <Button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="w-full sm:w-auto shrink-0 cursor-pointer"
            >
              <Camera />
              <span>Scan QR Tiket</span>
            </Button>
          )}
        </div>
      </div>

      {selectedEventId ? (
        <Card className="overflow-hidden py-0">
          {currentEventInvitations.length === 0 ? (
            <div className="p-4 sm:p-6">
              <AdminEmptyState
                icon={Users}
                title="Belum Ada Tamu Diundang"
                description="Belum ada tamu yang dikirimkan undangan untuk pementasan ini. Gunakan menu Distribusi Undangan untuk mulai mengundang."
              />
            </div>
          ) : filteredInvitations.length === 0 ? (
            <div className="p-4 sm:p-6">
              <AdminEmptyState
                icon={Search}
                title="Tidak Ditemukan"
                description="Tidak ada tamu yang sesuai dengan filter status atau pencarian nama saat ini."
              />
            </div>
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead className="w-12 text-center text-micro uppercase tracking-wider">
                        No
                      </TableHead>
                      <TableHead className="text-micro uppercase tracking-wider">
                        Nama Tamu Undangan
                      </TableHead>
                      <TableHead className="text-micro uppercase tracking-wider">
                        Kategori
                      </TableHead>
                      <TableHead className="text-micro uppercase tracking-wider">
                        Status Konfirmasi
                      </TableHead>
                      <TableHead className="text-right w-32 text-micro uppercase tracking-wider">
                        Aksi
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredInvitations.map((inv, idx) => (
                      <TableRow key={inv.id}>
                        <TableCell className="text-center text-muted-foreground font-mono tabular-nums">
                          {idx + 1}
                        </TableCell>
                        <TableCell className="font-semibold text-foreground">
                          {inv.guests?.name || 'Tamu'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {inv.guests?.category || '-'}
                        </TableCell>
                        <TableCell>{getStatusBadge(inv)}</TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant={inv.checked_in ? 'ghost' : 'outline'}
                            size="sm"
                            onClick={() => handleManualToggleCheckIn(inv)}
                            disabled={updatingId === inv.id}
                            className="cursor-pointer"
                          >
                            {updatingId === inv.id
                              ? '...'
                              : inv.checked_in
                              ? 'Batalkan'
                              : 'Check-In'}
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className="md:hidden divide-y">
                {filteredInvitations.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="font-semibold text-sm text-foreground truncate">
                        {inv.guests?.name || 'Tamu'}
                      </p>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-micro text-muted-foreground">
                          {inv.guests?.category || '-'}
                        </span>
                        {getStatusBadge(inv)}
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant={inv.checked_in ? 'outline' : 'default'}
                      size="sm"
                      onClick={() => handleManualToggleCheckIn(inv)}
                      disabled={updatingId === inv.id}
                      className="shrink-0 cursor-pointer"
                    >
                      {updatingId === inv.id
                        ? '...'
                        : inv.checked_in
                        ? 'Batal'
                        : 'Check-In'}
                    </Button>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      ) : (
        <AdminEmptyState
          icon={ClipboardCheck}
          title="Pilih Jadwal Pementasan"
          description="Silakan tentukan pementasan terlebih dahulu untuk melihat daftar konfirmasi kehadiran tamu."
        />
      )}

      {selectedEventId && (
        <ScanLogsPanel
          key={selectedEventId}
          selectedEventId={selectedEventId}
          refreshKey={scanRefreshKey}
        />
      )}

      {isScannerOpen && (
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          invitations={currentEventInvitations}
          onCheckIn={handleCheckIn}
        />
      )}
    </div>
  );
}
