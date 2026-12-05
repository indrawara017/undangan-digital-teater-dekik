'use client';

import { useMemo } from 'react';
import { Search, User, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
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
import type { CastMember } from '@/app/admin/anggota/_components';
import {
  filterMembersByGeneration,
  formatGenerationBadge,
  formatGenerationLabel,
  getAvailableGenerations,
} from '@/lib/members';
import { cn } from '@/lib/utils';

const DEFAULT_ROLES = [
  'Sutradara',
  'Penulis Naskah',
  'Pemeran Utama',
  'Pemeran Pendukung',
  'Penata Musik',
  'Penata Busana & Rias',
  'Penata Artistik & Panggung',
  'Tim Produksi / Crew',
] as const;

export function MemberAvatar({
  photoUrl,
  name,
  size = 'md',
}: {
  photoUrl?: string;
  name: string;
  size?: 'md' | 'lg';
}) {
  const sizeClass = size === 'lg' ? 'size-11' : 'size-10';
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        className={cn(sizeClass, 'aspect-square object-cover rounded-md bg-muted border shrink-0')}
      />
    );
  }
  return (
    <div
      className={cn(
        sizeClass,
        'aspect-square rounded-md bg-muted border shrink-0 flex items-center justify-center',
      )}
    >
      <User className="size-4 text-muted-foreground" />
    </div>
  );
}

interface CastPickerDialogProps {
  open: boolean;
  onClose: () => void;
  masterCast: CastMember[];
  assignedMemberIds: Set<string>;
  selectedMember: CastMember | null;
  isEditingExisting: boolean;
  roleInput: string;
  searchQuery: string;
  pickerGeneration: number | 'all';
  onSelectMember: (member: CastMember) => void;
  onClearSelectedMember: () => void;
  onRoleInputChange: (value: string) => void;
  onSearchQueryChange: (value: string) => void;
  onPickerGenerationChange: (value: number | 'all') => void;
  onAssign: () => void;
}

export function CastPickerDialog({
  open,
  onClose,
  masterCast,
  assignedMemberIds,
  selectedMember,
  isEditingExisting,
  roleInput,
  searchQuery,
  pickerGeneration,
  onSelectMember,
  onClearSelectedMember,
  onRoleInputChange,
  onSearchQueryChange,
  onPickerGenerationChange,
  onAssign,
}: CastPickerDialogProps) {
  const availableGenerations = useMemo(
    () => getAvailableGenerations(masterCast),
    [masterCast],
  );

  const filteredAvailable = useMemo(() => {
    const byGen = filterMembersByGeneration(masterCast, pickerGeneration);
    if (!searchQuery.trim()) return byGen;
    const q = searchQuery.toLowerCase();
    return byGen.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        (m.position || '').toLowerCase().includes(q) ||
        formatGenerationLabel(m.generation).toLowerCase().includes(q),
    );
  }, [masterCast, pickerGeneration, searchQuery]);

  const dialogTitle = !selectedMember
    ? 'Pilih Anggota Keturunan'
    : isEditingExisting
      ? 'Edit Job Pementasan'
      : 'Tetapkan Job Pementasan';

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent showCloseButton={false} className="sm:max-w-sm">
        <DialogHeader centered>
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>

        {selectedMember ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onAssign();
            }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <DialogBody className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                <MemberAvatar photoUrl={selectedMember.photoUrl} name={selectedMember.name} size="lg" />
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
                  onChange={(e) => onRoleInputChange(e.target.value)}
                  autoFocus
                />
                <datalist id="cast-roles-list">
                  {DEFAULT_ROLES.map((role) => (
                    <option key={role} value={role} />
                  ))}
                </datalist>
              </div>
            </DialogBody>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => (isEditingExisting ? onClose() : onClearSelectedMember())}
                className="cursor-pointer"
              >
                {isEditingExisting ? 'Batal' : 'Kembali'}
              </Button>
              <Button type="submit" disabled={!roleInput.trim()} className="cursor-pointer">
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
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  className="pl-9 pr-9"
                />
                {searchQuery && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-xs"
                    onClick={() => onSearchQueryChange('')}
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
                    onPickerGenerationChange(val === 'all' ? 'all' : Number.parseInt(val, 10))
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
                  {filteredAvailable.map((member) => (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => onSelectMember(member)}
                      className="flex items-center justify-between gap-3 p-2.5 rounded-lg hover:bg-muted/50 border border-transparent hover:border-border transition-colors text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar photoUrl={member.photoUrl} name={member.name} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 min-w-0">
                            <span className="text-xs font-semibold text-foreground truncate">
                              {member.name}
                            </span>
                            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 shrink-0 tabular-nums">
                              {formatGenerationBadge(member.generation)}
                            </Badge>
                          </div>
                          <span className="text-[11px] text-muted-foreground block truncate">
                            {member.position || 'Anggota'}
                          </span>
                        </div>
                      </div>
                      {assignedMemberIds.has(member.id) && (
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
              <Button type="button" variant="outline" onClick={onClose} className="cursor-pointer">
                Batal
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
