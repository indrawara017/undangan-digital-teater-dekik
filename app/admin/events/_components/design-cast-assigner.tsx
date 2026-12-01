'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, Edit2, Search, X, Users, User } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  filterMembersByGeneration,
  formatGenerationBadge,
  formatGenerationLabel,
  getAvailableGenerations,
  parseGenerationInput,
  sortMembersByGenerationAndName,
} from '@/lib/members';

export interface EventCastEntry {
  memberId: string;
  name: string;
  photoUrl: string;
  role: string;
  generation?: number | null;
  formalPosition?: string;
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const DEFAULT_ROLES = [
  'Sutradara',
  'Penulis Naskah',
  'Pemeran Utama',
  'Pemeran Pendukung',
  'Penata Musik',
  'Penata Busana & Rias',
  'Penata Artistik & Panggung',
  'Tim Produksi / Crew',
];

export function DesignCastAssigner({ eventId }: { eventId: string }) {
  const [masterCast, setMasterCast] = useState<CastMember[]>([]);
  const [eventCast, setEventCast] = useState<EventCastEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<CastMember | null>(null);
  const [roleInput, setRoleInput] = useState('Sutradara');
  const [searchQuery, setSearchQuery] = useState('');
  const [pickerGeneration, setPickerGeneration] = useState<number | 'all'>('all');
  const [isEditingExisting, setIsEditingExisting] = useState(false);
  const [pendingRemoveEntry, setPendingRemoveEntry] = useState<EventCastEntry | null>(null);

  const loadCastData = useCallback(async (): Promise<{
    master: CastMember[];
    assigned: EventCastEntry[];
  }> => {
    let loadedMaster: CastMember[] = [];
    let loadedEventCast: EventCastEntry[] = [];
    try {
      const { data: dbMembers } = await supabase
        .from('members')
        .select('id, name, generation, position, photo_url')
        .order('generation', { ascending: false, nullsFirst: false })
        .order('name', { ascending: true });
      if (dbMembers && dbMembers.length > 0) {
        loadedMaster = dbMembers.map(
          (m: {
            id: string;
            name: string;
            generation?: number | string | null;
            position?: string | null;
            photo_url?: string | null;
          }) => ({
            id: m.id,
            name: m.name,
            generation: parseGenerationInput(m.generation),
            position: m.position || '',
            photoUrl: m.photo_url || '',
          })
        );
      } else {
        const { data: masterData } = await supabase.storage
          .from('assets')
          .download('global/cast_members.json');
        if (masterData) {
          try {
            const parsed = JSON.parse(await masterData.text()) as Array<{
              id: string;
              name: string;
              generation?: number | string | null;
              position?: string;
              photoUrl?: string;
            }>;
            loadedMaster = parsed.map((m) => ({
              id: m.id,
              name: m.name,
              generation: parseGenerationInput(m.generation),
              position: m.position || '',
              photoUrl: m.photoUrl || '',
            }));
          } catch {}
        }
      }

      loadedMaster = sortMembersByGenerationAndName(loadedMaster, 'desc');

      const { data: dbEventCast } = await supabase
        .from('event_cast')
        .select('role, sort_order, members(id, name, generation, position, photo_url)')
        .eq('event_id', eventId)
        .order('sort_order', { ascending: true });

      if (dbEventCast && dbEventCast.length > 0) {
        loadedEventCast = dbEventCast
          .map((row: { role: string; members: unknown }): EventCastEntry | null => {
            const m = (Array.isArray(row.members) ? row.members[0] : row.members) as {
              id: string;
              name: string;
              generation?: number | string | null;
              position?: string | null;
              photo_url?: string | null;
            } | null;
            if (!m) return null;
            return {
              memberId: m.id,
              name: m.name,
              photoUrl: m.photo_url || '',
              role: row.role,
              generation: parseGenerationInput(m.generation),
              formalPosition: m.position || '',
            };
          })
          .filter((item): item is EventCastEntry => item !== null);
      } else {
        const { data: eventData } = await supabase.storage
          .from('assets')
          .download(`${eventId}/event_cast.json`);
        if (eventData) {
          try {
            const masterMap = new Map(loadedMaster.map((m) => [m.id, m]));
            const parsedCast = JSON.parse(await eventData.text()) as EventCastEntry[];
            loadedEventCast = parsedCast.map((entry) => {
              const master = masterMap.get(entry.memberId);
              return {
                ...entry,
                generation: entry.generation ?? master?.generation ?? null,
                formalPosition: entry.formalPosition ?? master?.position ?? '',
              };
            });
          } catch {}
        }
      }
    } catch (err) {
      console.error('Error loading event cast:', err);
    }
    return { master: loadedMaster, assigned: loadedEventCast };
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
    setRoleInput('Sutradara');
    setIsEditingExisting(false);
    setSearchQuery('');
    setPickerGeneration('all');
    setIsPickerOpen(true);
  };

  const handleSelectMember = (member: CastMember) => {
    setSelectedMember(member);
    setIsEditingExisting(false);
    setRoleInput('Sutradara');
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

    const existingIndex = eventCast.findIndex((c) => c.memberId === selectedMember.id);
    const existingEntry = existingIndex >= 0 ? eventCast[existingIndex] : undefined;
    let nextRole = roleInput.trim();
    let newList: EventCastEntry[];

    if (existingEntry) {
      if (isEditingExisting) {
        newList = eventCast.map((c) =>
          c.memberId === selectedMember.id ? { ...c, role: nextRole } : c
        );
      } else {
        const existingRoles = existingEntry.role.split(', ').map((r) => r.trim());
        if (existingRoles.includes(nextRole)) {
          toast.error(`${selectedMember.name} sudah memiliki peran "${nextRole}".`);
          return;
        }
        nextRole = [...existingRoles, nextRole].join(', ');
        newList = eventCast.map((c) =>
          c.memberId === selectedMember.id ? { ...c, role: nextRole } : c
        );
      }
    } else {
      const entry: EventCastEntry = {
        memberId: selectedMember.id,
        name: selectedMember.name,
        photoUrl: selectedMember.photoUrl,
        role: nextRole,
        generation: selectedMember.generation ?? null,
        formalPosition: selectedMember.position || '',
      };
      newList = [...eventCast, entry];
    }

    if (UUID_REGEX.test(selectedMember.id)) {
      const sortOrder = existingIndex >= 0 ? existingIndex : eventCast.length;
      const { error: dbError } = await supabase
        .from('event_cast')
        .upsert(
          {
            event_id: eventId,
            member_id: selectedMember.id,
            role: nextRole,
            sort_order: sortOrder,
          },
          { onConflict: 'event_id,member_id' }
        );

      if (dbError) {
        toast.error('Gagal menyimpan penugasan pemeran ke database: ' + dbError.message);
        return;
      }
    }

    await syncCastJsonMirror(newList);
    if (existingEntry) {
      toast.success(
        isEditingExisting
          ? `Peran untuk ${selectedMember.name} berhasil diperbarui!`
          : `Peran tambahan untuk ${selectedMember.name} berhasil disimpan!`
      );
    } else {
      toast.success(`${selectedMember.name} berhasil ditambahkan ke pementasan!`);
    }

    setSelectedMember(null);
    setRoleInput('Sutradara');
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

  const availableGenerations = useMemo(
    () => getAvailableGenerations(masterCast),
    [masterCast]
  );

  const assignedMemberIds = useMemo(
    () => new Set(eventCast.map((entry) => entry.memberId)),
    [eventCast]
  );

  const filteredAvailable = useMemo(() => {
    const byGen = filterMembersByGeneration(masterCast, pickerGeneration);
    if (!searchQuery.trim()) return byGen;
    const q = searchQuery.toLowerCase();
    return byGen.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.position || '').toLowerCase().includes(q) ||
        formatGenerationLabel(m.generation).toLowerCase().includes(q)
    );
  }, [masterCast, pickerGeneration, searchQuery]);

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex items-center justify-between gap-4">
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
                  {eventCast.map((entry, idx) => (
                    <TableRow key={entry.memberId}>
                      <TableCell className="text-center text-muted-foreground font-mono tabular-nums">
                        {idx + 1}
                      </TableCell>
                      <TableCell>
                        {entry.photoUrl ? (
                          <img
                            src={entry.photoUrl}
                            alt={entry.name}
                            className="size-10 aspect-square object-cover rounded-md bg-muted border shrink-0"
                          />
                        ) : (
                          <div className="size-10 aspect-square rounded-md bg-muted border shrink-0 flex items-center justify-center">
                            <User className="size-4 text-muted-foreground" />
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-semibold text-foreground">{entry.name}</span>
                          {(entry.generation || entry.formalPosition) && (
                            <span className="text-[11px] text-muted-foreground">
                              {entry.generation ? `${formatGenerationBadge(entry.generation)} · ` : ''}
                              {entry.formalPosition || 'Anggota'}
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="border-primary-border bg-primary-soft text-primary-content">
                          {entry.role}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            onClick={() => handleEditRole(entry)}
                            aria-label={`Ubah job ${entry.name}`}
                            title="Ubah Job Pementasan"
                            className="cursor-pointer"
                          >
                            <Edit2 />
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon-sm"
                            onClick={() => setPendingRemoveEntry(entry)}
                            aria-label={`Hapus pemeran ${entry.name}`}
                            title="Hapus Pemeran"
                            className="cursor-pointer"
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y rounded-lg border bg-muted/20">
              {eventCast.map((entry) => (
                <div key={entry.memberId} className="p-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {entry.photoUrl ? (
                      <img
                        src={entry.photoUrl}
                        alt={entry.name}
                        className="size-11 aspect-square object-cover rounded-md bg-muted border shrink-0"
                      />
                    ) : (
                      <div className="size-11 aspect-square rounded-md bg-muted border shrink-0 flex items-center justify-center">
                        <User className="size-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {entry.name}
                      </p>
                      {(entry.generation || entry.formalPosition) && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {entry.generation ? `${formatGenerationBadge(entry.generation)} · ` : ''}
                          {entry.formalPosition || 'Anggota'}
                        </p>
                      )}
                      <Badge variant="outline" className="border-primary-border bg-primary-soft text-primary-content">
                        {entry.role}
                      </Badge>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => handleEditRole(entry)}
                      aria-label={`Ubah job ${entry.name}`}
                      className="cursor-pointer"
                    >
                      <Edit2 />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => setPendingRemoveEntry(entry)}
                      aria-label={`Hapus pemeran ${entry.name}`}
                      className="cursor-pointer"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        <Dialog open={isPickerOpen} onOpenChange={(open) => !open && setIsPickerOpen(false)}>
          <DialogContent showCloseButton={false} className="sm:max-w-sm">
            <DialogHeader centered>
              <DialogTitle>
                {selectedMember
                  ? isEditingExisting
                    ? 'Edit Job Pementasan'
                    : 'Tetapkan Job Pementasan'
                  : 'Pilih Anggota Keturunan'}
              </DialogTitle>
            </DialogHeader>

            {selectedMember ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleAssign();
                }}
                className="flex min-h-0 flex-1 flex-col overflow-hidden"
              >
                <DialogBody className="space-y-4">
                  <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                    {selectedMember.photoUrl ? (
                      <img
                        src={selectedMember.photoUrl}
                        alt={selectedMember.name}
                        className="size-11 aspect-square object-cover rounded-md bg-muted shrink-0"
                      />
                    ) : (
                      <div className="size-11 aspect-square rounded-md bg-muted border shrink-0 flex items-center justify-center">
                        <User className="size-4 text-muted-foreground" />
                      </div>
                    )}
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm font-semibold text-foreground truncate">
                          {selectedMember.name}
                        </span>
                        <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 shrink-0 tabular-nums">
                          {formatGenerationBadge(selectedMember.generation)}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground block truncate">
                        Struktur Keturunan: {selectedMember.position || 'Anggota'}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="cast-role-input">Job di Pementasan Ini (Sebagai Apa)</Label>
                    <Input
                      id="cast-role-input"
                      list="cast-roles-list"
                      type="text"
                      placeholder="Pilih atau ketik job (contoh: Pemeran Utama)"
                      value={roleInput}
                      onChange={(e) => setRoleInput(e.target.value)}
                      autoFocus
                    />
                    <datalist id="cast-roles-list">
                      {DEFAULT_ROLES.map((r) => (
                        <option key={r} value={r} />
                      ))}
                    </datalist>
                  </div>
                </DialogBody>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      isEditingExisting ? setIsPickerOpen(false) : setSelectedMember(null)
                    }
                    className="cursor-pointer"
                  >
                    {isEditingExisting ? 'Batal' : 'Kembali'}
                  </Button>
                  <Button
                    type="submit"
                    disabled={!roleInput.trim()}
                    className="cursor-pointer"
                  >
                    Simpan
                  </Button>
                </DialogFooter>
              </form>
            ) : (
              <>
                <DialogBody className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
                    <Input
                      type="text"
                      placeholder="Cari nama, jabatan keturunan, atau angkatan..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-9 pr-9"
                    />
                    {searchQuery && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => setSearchQuery('')}
                        aria-label="Hapus pencarian seniman"
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
                      >
                        <X />
                      </Button>
                    )}
                  </div>

                  {availableGenerations.length > 0 && (
                    <Select
                      value={pickerGeneration === 'all' ? 'all' : String(pickerGeneration)}
                      onValueChange={(val) =>
                        setPickerGeneration(val === 'all' ? 'all' : Number.parseInt(val, 10))
                      }
                    >
                      <SelectTrigger className="w-full" aria-label="Filter keturunan picker">
                        <SelectValue placeholder="Semua Keturunan" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">Semua Keturunan</SelectItem>
                        {availableGenerations.map((gen) => (
                          <SelectItem key={gen} value={String(gen)}>
                            {formatGenerationLabel(gen)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}

                  {filteredAvailable.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-8">
                      {masterCast.length === 0
                        ? 'Belum ada data anggota di Keturunan Dekik.'
                        : 'Seniman tidak ditemukan.'}
                    </p>
                  ) : (
                    <div className="flex flex-col gap-1">
                      {filteredAvailable.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => handleSelectMember(m)}
                          className="flex items-center justify-between gap-3 p-2.5 rounded-lg hover:bg-muted/50 border border-transparent hover:border-border transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {m.photoUrl ? (
                              <img
                                src={m.photoUrl}
                                alt={m.name}
                                className="size-10 aspect-square object-cover rounded-md bg-muted shrink-0"
                              />
                            ) : (
                              <div className="size-10 aspect-square rounded-md bg-muted border shrink-0 flex items-center justify-center">
                                <User className="size-4 text-muted-foreground" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <span className="text-xs font-semibold text-foreground truncate">
                                  {m.name}
                                </span>
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 shrink-0 tabular-nums">
                                  {formatGenerationBadge(m.generation)}
                                </Badge>
                              </div>
                              <span className="text-[11px] text-muted-foreground block truncate">
                                {m.position || 'Anggota'}
                              </span>
                            </div>
                          </div>
                          {assignedMemberIds.has(m.id) && (
                            <Badge variant="secondary" className="text-[10px] shrink-0">
                              Ditugaskan
                            </Badge>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </DialogBody>

                <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsPickerOpen(false)}
                    className="cursor-pointer"
                  >
                    Batal
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>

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
