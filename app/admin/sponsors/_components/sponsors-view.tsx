'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Edit2,
  Globe,
  Handshake,
  Plus,
  Search,
  Theater,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { parseSponsorDisplayName } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import {
  deleteSponsorAsset,
  getSponsorPublicUrl,
  getSponsorStoragePrefix,
  GLOBAL_SPONSORS_PREFIX,
  listSponsorsByPrefix,
} from '@/lib/sponsor-storage';
import type { EventItem, StorageFileItem } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useAdminBreadcrumb } from '@/components/admin-breadcrumb-context';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AdminDataTable,
  AdminEmptyState,
  AdminSearchInput,
  AdminStatStrip,
  ConfirmAlertDialog,
  type AdminDataColumn,
} from '@/app/admin/_components';
import { SponsorFormModal } from '@/app/admin/_components/sponsor-form-modal';

export function SponsorsAdminView() {
  const [events, setEvents] = useState<Pick<EventItem, 'id' | 'title'>[]>([]);
  const [scope, setScope] = useState<string>('global');
  const [items, setItems] = useState<StorageFileItem[]>([]);
  const [globalCount, setGlobalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [cacheBust, setCacheBust] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemName, setEditingItemName] = useState<string | null>(null);
  const [pendingDeleteName, setPendingDeleteName] = useState<string | null>(null);

  const storagePrefix = getSponsorStoragePrefix(scope);
  const selectedScopeEvent =
    scope !== 'global' ? events.find((ev) => ev.id === scope) : undefined;

  useAdminBreadcrumb(
    selectedScopeEvent
      ? {
          parentOnClick: () => setScope('global'),
          trail: [{ label: selectedScopeEvent.title }],
        }
      : null,
  );

  const loadScopeSponsors = useCallback(async (targetPrefix: string) => {
    const [scopedItems, globalItems] = await Promise.all([
      listSponsorsByPrefix(targetPrefix),
      targetPrefix === GLOBAL_SPONSORS_PREFIX
        ? Promise.resolve(null)
        : listSponsorsByPrefix(GLOBAL_SPONSORS_PREFIX),
    ]);
    return {
      scopedItems,
      nextGlobalCount: globalItems ? globalItems.length : scopedItems.length,
    };
  }, []);

  const refreshSponsors = useCallback(async () => {
    const { scopedItems, nextGlobalCount } = await loadScopeSponsors(storagePrefix);
    setItems(scopedItems);
    setGlobalCount(nextGlobalCount);
    setLoading(false);
  }, [loadScopeSponsors, storagePrefix]);

  useEffect(() => {
    let active = true;
    supabase
      .from('events')
      .select('id, title')
      .order('created_at', { ascending: false })
      .then(({ data }) => {
        if (!active || !data) return;
        setEvents(data as Pick<EventItem, 'id' | 'title'>[]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    loadScopeSponsors(storagePrefix).then(({ scopedItems, nextGlobalCount }) => {
      if (!active) return;
      setItems(scopedItems);
      setGlobalCount(nextGlobalCount);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadScopeSponsors, storagePrefix]);

  const selectedEventTitle = useMemo(() => {
    if (scope === 'global') return 'Beranda (Global)';
    return events.find((ev) => ev.id === scope)?.title || 'Pementasan';
  }, [events, scope]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return items;
    return items.filter((item) =>
      parseSponsorDisplayName(item.name).toLowerCase().includes(q)
    );
  }, [items, searchQuery]);

  const openAddModal = () => {
    setEditingItemName(null);
    setIsModalOpen(true);
  };

  const openEditModal = (fileName: string) => {
    setEditingItemName(fileName);
    setIsModalOpen(true);
  };

  const executeDelete = async () => {
    if (!pendingDeleteName) return;
    const result = await deleteSponsorAsset(storagePrefix, pendingDeleteName);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success('Sponsor berhasil dihapus');
    setPendingDeleteName(null);
    setCacheBust((c) => c + 1);
    void revalidatePublicContent('sponsors');
    void refreshSponsors();
  };

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Sponsor"
        items={[
          { label: 'Sponsor Terpilih', value: items.length, icon: Handshake },
          { label: 'Sponsor Beranda', value: globalCount, icon: Globe },
          { label: 'Pementasan', value: events.length, icon: Theater },
        ]}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari nama sponsor atau mitra..."
          ariaLabel="Cari sponsor"
          clearLabel="Hapus pencarian sponsor"
        />

        <div className="flex items-center gap-2">
          <Select
            value={scope}
            onValueChange={(nextScope) => {
              setLoading(true);
              setScope(nextScope);
            }}
          >
            <SelectTrigger
              className="flex-1 sm:w-56"
              aria-label="Pilih cakupan sponsor"
            >
              <SelectValue placeholder="Pilih cakupan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="global">Sponsor Beranda (Global)</SelectItem>
              {events.map((ev) => (
                <SelectItem key={ev.id} value={ev.id}>
                  Pementasan: {ev.title}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={openAddModal}
            className="shrink-0 cursor-pointer"
          >
            <Plus />
            <span>Tambah Sponsor</span>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden py-0">
        <AdminDataTable
          data={filteredItems}
          loading={loading}
          loadingText="Memuat daftar sponsor..."
          keyExtractor={(item) => item.name}
          emptyState={
            <div className="p-4 sm:p-6">
              <AdminEmptyState
                icon={searchQuery ? Search : Handshake}
                title={searchQuery ? 'Sponsor Tidak Ditemukan' : 'Belum Ada Sponsor'}
                description={
                  searchQuery
                    ? `Tidak ada sponsor yang cocok dengan "${searchQuery}".`
                    : scope === 'global'
                      ? 'Tambahkan logo sponsor utama untuk ditampilkan pada sponsor berjalan di beranda.'
                      : `Tambahkan logo sponsor untuk pementasan ${selectedEventTitle}.`
                }
                actionLabel={searchQuery ? 'Reset Pencarian' : 'Tambah Sponsor'}
                onAction={searchQuery ? () => setSearchQuery('') : openAddModal}
              />
            </div>
          }
          columns={
            [
              {
                id: 'logo',
                header: 'Logo',
                headClassName: 'px-5 w-20',
                cellClassName: 'px-5 py-3.5',
                cell: (item) => {
                  const displayName = parseSponsorDisplayName(item.name);
                  const publicUrl = getSponsorPublicUrl(storagePrefix, item.name, cacheBust);
                  return (
                    <div className="size-10 rounded-md bg-background border p-1 flex items-center justify-center">
                      <Image
                        src={publicUrl}
                        alt={displayName}
                        width={40}
                        height={40}
                        unoptimized
                        className="h-full w-full object-contain"
                      />
                    </div>
                  );
                },
              },
              {
                id: 'name',
                header: 'Nama Sponsor / Mitra',
                headClassName: 'px-5',
                cellClassName: 'px-5 py-3.5 font-medium text-foreground',
                cell: (item) => parseSponsorDisplayName(item.name),
              },
              {
                id: 'scope',
                header: 'Cakupan',
                headClassName: 'px-5 w-52',
                cellClassName: 'px-5 py-3.5',
                cell: () => (
                  <Badge variant={scope === 'global' ? 'secondary' : 'outline'}>
                    {selectedEventTitle}
                  </Badge>
                ),
              },
              {
                id: 'actions',
                header: 'Aksi',
                headClassName: 'px-5 w-32 text-right',
                cellClassName: 'px-5 py-3.5 text-right',
                cell: (item) => {
                  const displayName = parseSponsorDisplayName(item.name);
                  return (
                    <div className="flex items-center justify-end gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon-sm"
                        onClick={() => openEditModal(item.name)}
                        aria-label={`Ubah sponsor ${displayName}`}
                        title="Ubah Sponsor"
                        className="cursor-pointer"
                      >
                        <Edit2 />
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon-sm"
                        onClick={() => setPendingDeleteName(item.name)}
                        aria-label={`Hapus sponsor ${displayName}`}
                        title="Hapus Sponsor"
                        className="cursor-pointer"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  );
                },
              },
            ] satisfies AdminDataColumn<StorageFileItem>[]
          }
          renderMobileCard={(item) => {
            const displayName = parseSponsorDisplayName(item.name);
            const publicUrl = getSponsorPublicUrl(storagePrefix, item.name, cacheBust);
            return (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-10 rounded-md bg-background border p-1 flex items-center justify-center shrink-0">
                    <Image
                      src={publicUrl}
                      alt={displayName}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-full w-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground truncate">
                      {displayName}
                    </p>
                    <Badge
                      variant={scope === 'global' ? 'secondary' : 'outline'}
                      className="mt-1 text-[11px]"
                    >
                      {selectedEventTitle}
                    </Badge>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    onClick={() => openEditModal(item.name)}
                    aria-label={`Ubah sponsor ${displayName}`}
                    className="cursor-pointer"
                  >
                    <Edit2 />
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="icon-sm"
                    onClick={() => setPendingDeleteName(item.name)}
                    aria-label={`Hapus sponsor ${displayName}`}
                    className="cursor-pointer"
                  >
                    <Trash2 />
                  </Button>
                </div>
              </div>
            );
          }}
        />
      </Card>

      <SponsorFormModal
        open={isModalOpen}
        storagePrefix={storagePrefix}
        editingFileName={editingItemName}
        cacheBust={cacheBust}
        onClose={() => setIsModalOpen(false)}
        onSaved={() => {
          setCacheBust((c) => c + 1);
          void refreshSponsors();
        }}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteName)}
        onOpenChange={(open) => !open && setPendingDeleteName(null)}
        title={`Hapus sponsor "${parseSponsorDisplayName(pendingDeleteName || '')}"?`}
        description="Logo mitra sponsor akan dihapus permanen dari penyimpanan."
        confirmLabel="Hapus Sponsor"
        onConfirm={executeDelete}
      />
    </div>
  );
}
