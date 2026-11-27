'use client';

import { Search, Plus, X, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AdminPageHeader } from '@/app/admin/_components';

interface AnggotaToolbarProps {
  searchQuery: string;
  setSearchQuery: (val: string) => void;
  totalMembers: number;
  onAddMember: () => void;
}

export function AnggotaToolbar({
  searchQuery,
  setSearchQuery,
  totalMembers,
  onAddMember,
}: AnggotaToolbarProps) {
  return (
    <div className="flex flex-col gap-4">
      <AdminPageHeader
        icon={Users}
        title="Master Database Anggota"
        badgeText={`${totalMembers} Anggota`}
        description="Kelola profil seniman, pemeran, dan kru teater untuk ditugaskan di setiap pementasan."
        actions={
          <Button type="button" onClick={onAddMember} className="cursor-pointer">
            <Plus />
            <span>Tambah Anggota</span>
          </Button>
        }
      />

      <Card>
        <CardContent className="pt-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground pointer-events-none" />
            <Input
              type="text"
              placeholder="Cari nama anggota, jabatan, atau ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Cari anggota"
              className="pl-9 pr-9"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian anggota"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="size-3.5" />
              </button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
