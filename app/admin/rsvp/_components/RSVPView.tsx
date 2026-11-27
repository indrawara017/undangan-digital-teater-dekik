'use client';

import { useState, useMemo } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Camera,
  ShieldCheck,
  Users,
  X,
  ClipboardCheck,
} from 'lucide-react';
import { QRScannerModal } from '@/app/components/QRScannerModal';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  AdminEmptyState,
  AdminMetricCard,
  AdminPageHeader,
} from '@/app/admin/_components';
import { supabase } from '@/lib/supabase';
import { submitTicketCheckIn } from '@/lib/checkin-client';
import type { EventItem, InvitationItem } from '@/lib/types';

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
    <div className="flex flex-col gap-5">
      <AdminPageHeader
        icon={ClipboardCheck}
        title="RSVP & Check-In Pintu"
        description="Pantau konfirmasi tamu VIP dan lakukan check-in cepat via QR scanner."
        actions={
          <>
            <Select value={selectedEventId || undefined} onValueChange={setSelectedEventId}>
              <SelectTrigger className="w-full sm:w-64">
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
                className="shrink-0 cursor-pointer"
              >
                <Camera />
                <span>Scan QR Tiket</span>
              </Button>
            )}
          </>
        }
      />

      {selectedEventId ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <AdminMetricCard label="Total Undangan" value={totalInvited} icon={Users} tone="default" />
            <AdminMetricCard label="Konfirmasi Hadir" value={totalAttending} icon={CheckCircle2} tone="info" />
            <AdminMetricCard label="Sudah Check-In" value={totalCheckedIn} icon={ShieldCheck} tone="success" />
          </div>

          <Card>
            <CardContent className="flex flex-col gap-4 pt-4">
              <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                <div className="relative w-full md:w-72">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                  <Input
                    type="text"
                    placeholder="Cari nama tamu..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    aria-label="Cari nama tamu RSVP"
                    className="pl-9 pr-9"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="Hapus pencarian"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 cursor-pointer"
                    >
                      <X className="size-3.5" />
                    </button>
                  )}
                </div>

                <Tabs value={filterStatus} onValueChange={setFilterStatus}>
                  <TabsList className="w-full md:w-auto justify-start overflow-x-auto no-scrollbar">
                    {statusOptions.map((st) => (
                      <TabsTrigger key={st} value={st} className="text-xs cursor-pointer shrink-0">
                        {st}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </Tabs>
              </div>

              {currentEventInvitations.length === 0 ? (
                <AdminEmptyState
                  icon={Users}
                  title="Belum Ada Tamu Diundang"
                  description="Belum ada tamu yang dikirimkan undangan untuk pementasan ini. Gunakan menu Kirim Undangan untuk mulai mengundang."
                />
              ) : filteredInvitations.length === 0 ? (
                <AdminEmptyState
                  icon={Search}
                  title="Tidak Ditemukan"
                  description="Tidak ada tamu yang sesuai dengan filter status atau pencarian nama saat ini."
                />
              ) : (
                <>
                  <div className="hidden md:block rounded-lg border overflow-hidden">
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

                  <div className="md:hidden divide-y rounded-lg border bg-muted/20">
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
            </CardContent>
          </Card>
        </>
      ) : (
        <AdminEmptyState
          icon={ClipboardCheck}
          title="Pilih Jadwal Pementasan"
          description="Silakan tentukan pementasan terlebih dahulu untuk melihat daftar konfirmasi kehadiran tamu."
        />
      )}

      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        invitations={currentEventInvitations}
        onCheckIn={handleCheckIn}
      />
    </div>
  );
}
