'use client';

import { useState, useMemo } from 'react';
import { Users, User, Trash2, Edit2, Search, ArrowUpDown } from 'lucide-react';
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
import {
  filterMembersByGeneration,
  formatGenerationBadge,
  formatGenerationLabel,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import type { CastMember } from './types';

interface AnggotaListProps {
  members: CastMember[];
  loading: boolean;
  searchQuery: string;
  selectedGeneration: string;
  onResetSearch: () => void;
  onEditMember: (member: CastMember) => void;
  onDeleteMember: (id: string) => void;
  onAddMember: () => void;
}

export function AnggotaList({
  members,
  loading,
  searchQuery,
  selectedGeneration,
  onResetSearch,
  onEditMember,
  onDeleteMember,
  onAddMember,
}: AnggotaListProps) {
  const [sortDirection, setSortDirection] = useState<'desc' | 'asc'>('desc');

  const filteredAndSortedMembers = useMemo(() => {
    const generationTarget: number | 'all' | 'unassigned' =
      selectedGeneration === 'all'
        ? 'all'
        : selectedGeneration === 'unassigned'
        ? 'unassigned'
        : Number.parseInt(selectedGeneration, 10) || 'all';

    const byGeneration = filterMembersByGeneration(members, generationTarget);
    const q = searchQuery.toLowerCase().trim();
    const searched = q
      ? byGeneration.filter((member) => {
          const genLabel = formatGenerationLabel(member.generation).toLowerCase();
          return (
            member.name.toLowerCase().includes(q) ||
            (member.position || '').toLowerCase().includes(q) ||
            genLabel.includes(q) ||
            member.id.toLowerCase().includes(q)
          );
        })
      : byGeneration;

    return sortMembersByGenerationAndName(searched, sortDirection);
  }, [members, selectedGeneration, searchQuery, sortDirection]);

  const toggleSort = () => {
    setSortDirection((prev) => (prev === 'desc' ? 'asc' : 'desc'));
  };

  if (loading) {
    return (
      <p className="p-8 text-xs text-muted-foreground text-center">
        Memuat daftar Keturunan Dekik...
      </p>
    );
  }

  if (members.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={Users}
          title="Belum Ada Anggota Keturunan"
          description="Tambahkan foto 1:1, keturunan angkatan, dan struktur formal anggota ke dalam Keturunan Dekik."
          actionLabel="Tambah Anggota Pertama"
          onAction={onAddMember}
        />
      </div>
    );
  }

  if (filteredAndSortedMembers.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={Search}
          title="Tidak Ditemukan"
          description={
            searchQuery
              ? `Tidak ada anggota yang cocok dengan pencarian "${searchQuery}".`
              : 'Belum ada anggota pada keturunan yang dipilih.'
          }
          actionLabel="Reset Filter"
          onAction={onResetSearch}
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
              <TableHead className="px-5 w-24 text-center text-micro uppercase tracking-wider">
                Foto 1:1
              </TableHead>
              <TableHead className="px-5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={toggleSort}
                  className="-ml-2 h-8 px-2 text-micro uppercase tracking-wider cursor-pointer"
                >
                  <span>Anggota &amp; Struktur Formal</span>
                  <ArrowUpDown />
                  <span className="text-nano text-muted-foreground lowercase">
                    ({sortDirection === 'desc' ? 'terbaru' : 'terlama'})
                  </span>
                </Button>
              </TableHead>
              <TableHead className="px-5 w-40 text-micro uppercase tracking-wider">
                Keturunan
              </TableHead>
              <TableHead className="px-5 text-right w-32 text-micro uppercase tracking-wider">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredAndSortedMembers.map((member) => (
              <TableRow key={member.id}>
                <TableCell className="px-5 py-3.5 text-center">
                  <div className="size-11 aspect-square mx-auto rounded-lg overflow-hidden bg-muted border shrink-0 flex items-center justify-center">
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User className="size-4 text-muted-foreground" />
                    )}
                  </div>
                </TableCell>

                <TableCell className="px-5 py-3.5">
                  <div className="flex flex-col">
                    <span className="font-medium text-foreground">{member.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {member.position || 'Anggota'}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="px-5 py-3.5">
                  <Badge variant="outline" className="tabular-nums">
                    {formatGenerationLabel(member.generation)}
                  </Badge>
                </TableCell>

                <TableCell className="px-5 py-3.5 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => onEditMember(member)}
                      aria-label={`Edit ${member.name}`}
                      title="Edit Anggota"
                      className="cursor-pointer"
                    >
                      <Edit2 />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => onDeleteMember(member.id)}
                      aria-label={`Hapus ${member.name}`}
                      title="Hapus Anggota"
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

      <div className="md:hidden divide-y">
        {filteredAndSortedMembers.map((member) => (
          <div key={member.id} className="p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="size-11 aspect-square rounded-lg overflow-hidden bg-muted border shrink-0 flex items-center justify-center">
                {member.photoUrl ? (
                  <img
                    src={member.photoUrl}
                    alt={member.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="size-4 text-muted-foreground" />
                )}
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex items-center gap-1.5 min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">
                    {member.name}
                  </p>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 shrink-0 tabular-nums">
                    {formatGenerationBadge(member.generation)}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground truncate">
                  {member.position || 'Anggota'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={() => onEditMember(member)}
                aria-label={`Edit ${member.name}`}
                className="cursor-pointer"
              >
                <Edit2 />
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="icon-sm"
                onClick={() => onDeleteMember(member.id)}
                aria-label={`Hapus ${member.name}`}
                className="cursor-pointer"
              >
                <Trash2 />
              </Button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
