'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, Edit2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminEmptyState, ConfirmAlertDialog } from '@/app/admin/_components';
import type { CastMember } from '@/app/admin/anggota/_components';
import {
  formatGenerationBadge,
  parseGenerationInput,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import { CastPickerDialog, MemberAvatar } from './cast-picker-dialog';

export interface EventCastEntry {
  memberId: string;
  name: string;
  photoUrl: string;
  role: string;
  generation?: number | null;
  formalPosition?: string;
}

interface RawMemberRow {
  id: string;
  name: string;
  generation?: number | string | null;
  position?: string | null;
  photo_url?: string | null;
  photoUrl?: string | null;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_ROLE = 'Sutradara';

function formatMemberSubtitle(generation?: number | null, formalPosition?: string): string | null {
  if (!generation && !formalPosition) return null;
  const genPrefix = generation ? `${formatGenerationBadge(generation)} · ` : '';
  return `${genPrefix}${formalPosition || 'Anggota'}`;
}

async function fetchMasterMembers(): Promise<CastMember[]> {
  const { data: dbMembers } = await supabase
    .from('members')
    .select('id, name, generation, position, photo_url')
    .order('generation', { ascending: false, nullsFirst: false })
    .order('name', { ascending: true });

  if (dbMembers && dbMembers.length > 0) {
    const mapped = (dbMembers as RawMemberRow[]).map((m) => ({
      id: m.id,
      name: m.name,
      generation: parseGenerationInput(m.generation),
      position: m.position || '',
      photoUrl: m.photo_url || '',
    }));
    return sortMembersByGenerationAndName(mapped, 'desc');
  }

  const { data: masterData } = await supabase.storage
    .from('assets')
    .download('global/cast_members.json');
  if (!masterData) return [];

  try {
    const parsed = JSON.parse(await masterData.text()) as RawMemberRow[];
    const mapped = parsed.map((m) => ({
      id: m.id,
      name: m.name,
      generation: parseGenerationInput(m.generation),
      position: m.position || '',
      photoUrl: m.photoUrl || '',
    }));
    return sortMembersByGenerationAndName(mapped, 'desc');
  } catch {
    return [];
  }
}

async function fetchAssignedEventCast(
  eventId: string,
  masterMembers: CastMember[],
): Promise<EventCastEntry[]> {
  const { data: dbEventCast } = await supabase
    .from('event_cast')
    .select('role, sort_order, members(id, name, generation, position, photo_url)')
    .eq('event_id', eventId)
    .order('sort_order', { ascending: true });

  if (dbEventCast && dbEventCast.length > 0) {
    return dbEventCast
      .map((row: { role: string; members: unknown }): EventCastEntry | null => {
        const member = (Array.isArray(row.members) ? row.members[0] : row.members) as RawMemberRow | null;
        if (!member) return null;
        return {
          memberId: member.id,
          name: member.name,
          photoUrl: member.photo_url || '',
          role: row.role,
          generation: parseGenerationInput(member.generation),
          formalPosition: member.position || '',
        };
      })
      .filter((item): item is EventCastEntry => item !== null);
  }

  const { data: eventData } = await supabase.storage
    .from('assets')
    .download(`${eventId}/event_cast.json`);
  if (!eventData) return [];

  try {
    const masterMap = new Map(masterMembers.map((m) => [m.id, m]));
    const parsedCast = JSON.parse(await eventData.text()) as EventCastEntry[];
    return parsedCast.map((entry) => {
      const master = masterMap.get(entry.memberId);
      return {
        ...entry,
        generation: entry.generation ?? master?.generation ?? null,
        formalPosition: entry.formalPosition ?? master?.position ?? '',
      };
    });
  } catch {
    return [];
  }
}

type CastAssignmentResult =
  | { error: string }
  | {
      nextList: EventCastEntry[];
      nextRole: string;
      sortOrder: number;
      successMessage: string;
    };

function buildCastAssignment(
  eventCast: EventCastEntry[],
  member: CastMember,
  rawRole: string,
  isEditingExisting: boolean,
): CastAssignmentResult {
  const trimmedRole = rawRole.trim();
  const existingIndex = eventCast.findIndex((c) => c.memberId === member.id);
  const existingEntry = existingIndex >= 0 ? eventCast[existingIndex] : undefined;

  if (!existingEntry) {
    const entry: EventCastEntry = {
      memberId: member.id,
      name: member.name,
      photoUrl: member.photoUrl,
      role: trimmedRole,
      generation: member.generation ?? null,
      formalPosition: member.position || '',
    };
    return {
      nextList: [...eventCast, entry],
      nextRole: trimmedRole,
      sortOrder: eventCast.length,
      successMessage: `${member.name} berhasil ditambahkan ke pementasan!`,
    };
  }

  let nextRole = trimmedRole;
  if (!isEditingExisting) {
    const existingRoles = existingEntry.role.split(', ').map((r) => r.trim());
    if (existingRoles.includes(trimmedRole)) {
      return { error: `${member.name} sudah memiliki peran "${trimmedRole}".` };
    }
    nextRole = [...existingRoles, trimmedRole].join(', ');
  }

  const nextList = eventCast.map((c) =>
    c.memberId === member.id ? { ...c, role: nextRole } : c,
  );

  return {
    nextList,
    nextRole,
    sortOrder: existingIndex,
    successMessage: isEditingExisting
      ? `Peran untuk ${member.name} berhasil diperbarui!`
      : `Peran tambahan untuk ${member.name} berhasil disimpan!`,
  };
}

function CastActionButtons({
  entry,
  onEdit,
  onRemove,
  showTitles = false,
}: {
  entry: EventCastEntry;
  onEdit: (entry: EventCastEntry) => void;
  onRemove: (entry: EventCastEntry) => void;
  showTitles?: boolean;
}) {
  return (
    <div className="flex items-center justify-end gap-1.5 shrink-0">
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        onClick={() => onEdit(entry)}
        aria-label={`Ubah job ${entry.name}`}
        title={showTitles ? 'Ubah Job Pementasan' : undefined}
        className="cursor-pointer"
      >
        <Edit2 />
      </Button>
      <Button
        type="button"
        variant="destructive"
        size="icon-sm"
        onClick={() => onRemove(entry)}
        aria-label={`Hapus pemeran ${entry.name}`}
        title={showTitles ? 'Hapus Pemeran' : undefined}
        className="cursor-pointer"
      >
        <Trash2 />
      </Button>
    </div>
  );
}

export function DesignCastAssigner({ eventId }: { eventId: string }) {
  const [masterCast, setMasterCast] = useState<CastMember[]>([]);
  const [eventCast, setEventCast] = useState<EventCastEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<CastMember | null>(null);
  const [roleInput, setRoleInput] = useState(DEFAULT_ROLE);
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerGeneration, setPickerGeneration] = useState<number | 'all'>('all');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [pendingRemoveEntry, setPendingRemoveEntry] = useState<EventCastEntry | null>(null);

  const loadCastData = useCallback(async () => {
    try {
      const master = await fetchMasterMembers();
      const assigned = await fetchAssignedEventCast(eventId, master);
      return { master, assigned };
    } catch (err) {
      console.error('Error loading event cast:', err);
      return { master: [], assigned: [] };
    }
  }, [eventId]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    loadCastData().then(({ master, assigned }) => {
      if (!active) return;
      setMasterCast(master);
      setEventCast(assigned);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [eventId, loadCastData]);

  const syncCastJsonMirror = async (newList: EventCastEntry[]) => {
    const jsonBlob = new Blob([JSON.stringify(newList, null, 2)], {
      type: 'application/json',
    });
    const { error } = await supabase.storage
      .from('assets')
      .upload(`${eventId}/event_cast.json`, jsonBlob, { upsert: true });
    if (error) {
      console.warn('Mirror event_cast.json notice:', error.message);
    }
    setEventCast(newList);
    void revalidatePublicContent(['events', 'members']);
  };

  const openPicker = () => {
    setSelectedMember(null);
    setRoleInput(DEFAULT_ROLE);
    setIsEditingExisting(false);
    setSearchQuery('');
    setPickerGeneration('all');
    setIsPickerOpen(true);
  };

  const handleSelectMember = (member: CastMember) => {
    setSelectedMember(member);
    setIsEditingExisting(false);
    setRoleInput(DEFAULT_ROLE);
  };

  const handleEditRole = (entry: EventCastEntry) => {
    setSelectedMember({
      id: entry.memberId,
      name: entry.name,
      photoUrl: entry.photoUrl,
      generation: entry.generation ?? null,
      position: entry.formalPosition || '',
    });
    setRoleInput(entry.role);
    setIsEditingExisting(true);
    setIsPickerOpen(true);
  };

  const handleAssign = async () => {
    if (!selectedMember || !roleInput.trim()) return;

    const result = buildCastAssignment(eventCast, selectedMember, roleInput, isEditingExisting);
    if ('error' in result) {
      toast.error(result.error);
      return;
    }

    if (UUID_REGEX.test(selectedMember.id)) {
      const { error: dbError } = await supabase
        .from('event_cast')
        .upsert(
          {
            event_id: eventId,
            member_id: selectedMember.id,
            role: result.nextRole,
            sort_order: result.sortOrder,
          },
          { onConflict: 'event_id,member_id' },
        );

      if (dbError) {
        toast.error('Gagal menyimpan penugasan pemeran ke database: ' + dbError.message);
        return;
      }
    }

    await syncCastJsonMirror(result.nextList);
    toast.success(result.successMessage);

    setSelectedMember(null);
    setRoleInput(DEFAULT_ROLE);
    setIsPickerOpen(false);
    setIsEditingExisting(false);
  };

  const executeRemoveMember = async () => {
    if (!pendingRemoveEntry) return;
    const memberId = pendingRemoveEntry.memberId;

    if (UUID_REGEX.test(memberId)) {
      const { error: dbError } = await supabase
        .from('event_cast')
        .delete()
        .eq('event_id', eventId)
        .eq('member_id', memberId);

      if (dbError) {
        toast.error('Gagal menghapus pemeran dari database: ' + dbError.message);
        return;
      }
    }

    const newList = eventCast.filter((c) => c.memberId !== memberId);
    await syncCastJsonMirror(newList);
    toast.success('Pemeran berhasil dihapus dari pementasan.');
  };

  const assignedMemberIds = useMemo(
    () => new Set(eventCast.map((entry) => entry.memberId)),
    [eventCast],
  );

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Daftar Pemeran</span>
            <Badge variant="secondary" className="tabular-nums">
              {eventCast.length}
            </Badge>
          </div>

          <Button type="button" size="sm" onClick={openPicker} className="cursor-pointer">
            <Plus />
            <span>Tambah Pemeran</span>
          </Button>
        </div>

        {loading ? (
          <p className="py-6 text-xs text-muted-foreground text-center">
            Memuat daftar pemeran...
          </p>
        ) : eventCast.length === 0 ? (
          <AdminEmptyState
            icon={Users}
            title="Belum Ada Pemeran Ditugaskan"
            description="Pilih seniman atau tim produksi dari daftar Keturunan Dekik dan tetapkan peran mereka untuk pementasan ini."
            actionLabel="Tambah Pemeran"
            onAction={openPicker}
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
                    <TableHead className="w-16 text-micro uppercase tracking-wider">Foto 1:1</TableHead>
                    <TableHead className="text-micro uppercase tracking-wider">
                      Nama &amp; Keturunan
                    </TableHead>
                    <TableHead className="text-micro uppercase tracking-wider">Job Pementasan</TableHead>
                    <TableHead className="text-right w-24 text-micro uppercase tracking-wider">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {eventCast.map((entry, idx) => {
                    const subtitle = formatMemberSubtitle(entry.generation, entry.formalPosition);
                    return (
                      <TableRow key={entry.memberId}>
                        <TableCell className="text-center text-muted-foreground font-mono tabular-nums">
                          {idx + 1}
                        </TableCell>
                        <TableCell>
                          <MemberAvatar photoUrl={entry.photoUrl} name={entry.name} />
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            <span className="font-semibold text-foreground">{entry.name}</span>
                            {subtitle && (
                              <span className="text-[11px] text-muted-foreground">{subtitle}</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className="border-primary-border bg-primary-soft text-primary-content">
                            {entry.role}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <CastActionButtons
                            entry={entry}
                            onEdit={handleEditRole}
                            onRemove={setPendingRemoveEntry}
                            showTitles
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y rounded-lg border bg-muted/20">
              {eventCast.map((entry) => {
                const subtitle = formatMemberSubtitle(entry.generation, entry.formalPosition);
                return (
                  <div key={entry.memberId} className="p-3.5 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <MemberAvatar photoUrl={entry.photoUrl} name={entry.name} size="lg" />
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-semibold text-foreground truncate">
                          {entry.name}
                        </p>
                        {subtitle && (
                          <p className="text-[11px] text-muted-foreground truncate">{subtitle}</p>
                        )}
                        <Badge
                          variant="outline"
                          className="border-primary-border bg-primary-soft text-primary-content whitespace-normal text-left max-w-full"
                        >
                          {entry.role}
                        </Badge>
                      </div>
                    </div>
                    <CastActionButtons
                      entry={entry}
                      onEdit={handleEditRole}
                      onRemove={setPendingRemoveEntry}
                    />
                  </div>
                );
              })}
            </div>
          </>
        )}

        <CastPickerDialog
          open={isPickerOpen}
          onClose={() => setIsPickerOpen(false)}
          masterCast={masterCast}
          assignedMemberIds={assignedMemberIds}
          selectedMember={selectedMember}
          isEditingExisting={isEditingExisting}
          roleInput={roleInput}
          searchQuery={searchQuery}
          pickerGeneration={pickerGeneration}
          onSelectMember={handleSelectMember}
          onClearSelectedMember={() => setSelectedMember(null)}
          onRoleInputChange={setRoleInput}
          onSearchQueryChange={setSearchQuery}
          onPickerGenerationChange={setPickerGeneration}
          onAssign={() => void handleAssign()}
        />

        <ConfirmAlertDialog
          open={Boolean(pendingRemoveEntry)}
          onOpenChange={(open) => !open && setPendingRemoveEntry(null)}
          title={`Hapus ${pendingRemoveEntry?.name || 'pemeran'}?`}
          description="Pemeran ini akan dikeluarkan dari susunan tim pementasan aktif."
          confirmLabel="Hapus Pemeran"
          onConfirm={executeRemoveMember}
        />
      </CardContent>
    </Card>
  );
}

export { DesignCastAssigner as EventCastAssigner };
