'use client';

import { useState, useMemo } from 'react';
import { Users, User, Trash2, Edit2, Search, ArrowUpDown } from 'lucide-react';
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
import type { CastMember } from './types';

interface AnggotaListProps {
  members: CastMember[];
  loading: boolean;
  searchQuery: string;
  onResetSearch: () => void;
  onEditMember: (member: CastMember) => void;
  onDeleteMember: (id: string) => void;
  onAddMember: () => void;
}

export function AnggotaList({
  members,
  loading,
  searchQuery,
  onResetSearch,
  onEditMember,
  onDeleteMember,
  onAddMember,
}: AnggotaListProps) {
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const filteredAndSortedMembers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const result = members.filter(
      (member) =>
        member.name.toLowerCase().includes(q) ||
        (member.position || '').toLowerCase().includes(q) ||
        member.id.toLowerCase().includes(q)
    );

    result.sort((a, b) => {
      const comparison = a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
      return sortDirection === 'asc' ? comparison : -comparison;
    });

    return result;
  }, [members, searchQuery, sortDirection]);

  const toggleSort = () => {
    setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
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
          title="Belum Ada Anggota Terdaftar"
          description="Tambahkan profil anggota, pemeran, atau kru produksi ke dalam daftar Keturunan Dekik."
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
          description={`Tidak ada anggota yang cocok dengan pencarian "${searchQuery}".`}
          actionLabel="Reset Pencarian"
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
                Foto
              </TableHead>
              <TableHead className="px-5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={toggleSort}
                  className="-ml-2 h-8 px-2 text-micro uppercase tracking-wider cursor-pointer"
                >
                  <span>Nama Anggota</span>
                  <ArrowUpDown />
                  <span className="text-nano text-muted-foreground lowercase">
                    ({sortDirection === 'asc' ? 'A-Z' : 'Z-A'})
                  </span>
                </Button>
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
                  <div className="w-10 h-12 mx-auto rounded-md overflow-hidden bg-muted border shrink-0 flex items-center justify-center">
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
                      {member.position || 'Anggota Teater Dekik'}
                    </span>
                  </div>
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
              <div className="w-11 h-14 rounded-md overflow-hidden bg-muted border shrink-0 flex items-center justify-center">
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
              <div className="min-w-0">
                <p className="font-semibold text-sm text-foreground truncate">
                  {member.name}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {member.position || 'Anggota Teater Dekik'}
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
