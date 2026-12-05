'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { Plus, Trash2, Edit2, Handshake } from 'lucide-react';
import { toast } from 'sonner';
import { parseSponsorDisplayName } from '@/lib/assets';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import {
  deleteSponsorAsset,
  getSponsorPublicUrl,
  getSponsorStoragePrefix,
  listSponsorsByPrefix,
} from '@/lib/sponsor-storage';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AdminEmptyState, ConfirmAlertDialog } from '@/app/admin/_components';
import { SponsorFormModal } from '@/app/admin/_components/sponsor-form-modal';
import type { StorageFileItem } from '@/lib/types';

export interface DesignSponsorsProps {
  eventId: string;
}

export function DesignSponsors({ eventId }: DesignSponsorsProps) {
  const [items, setItems] = useState<StorageFileItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(true);
  const [cacheBust, setCacheBust] = useState(0);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItemName, setEditingItemName] = useState<string | null>(null);
  const [pendingDeleteSponsor, setPendingDeleteSponsor] = useState<string | null>(null);

  const storagePrefix = getSponsorStoragePrefix(eventId);

  const refreshSponsors = useCallback(async () => {
    const filtered = await listSponsorsByPrefix(storagePrefix);
    setItems(filtered);
    setLoadingItems(false);
  }, [storagePrefix]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    listSponsorsByPrefix(storagePrefix).then((filtered) => {
      if (!active) return;
      setItems(filtered);
      setLoadingItems(false);
    });
    return () => {
      active = false;
    };
  }, [eventId, storagePrefix]);

  const openAddModal = () => {
    setEditingItemName(null);
    setIsModalOpen(true);
  };

  const openEditModal = (fileName: string) => {
    setEditingItemName(fileName);
    setIsModalOpen(true);
  };

  const executeDeleteSponsor = async () => {
    if (!pendingDeleteSponsor) return;

    const result = await deleteSponsorAsset(storagePrefix, pendingDeleteSponsor);
    if (!result.ok) {
      toast.error(result.message);
      return;
    }

    toast.success('Sponsor berhasil dihapus');
    setPendingDeleteSponsor(null);
    setCacheBust((c) => c + 1);
    void revalidatePublicContent(['events', 'sponsors']);
    void refreshSponsors();
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted-foreground">Daftar Sponsor</span>
            <Badge variant="secondary" className="tabular-nums">
              {items.length}
            </Badge>
          </div>

          <Button type="button" size="sm" onClick={openAddModal} className="cursor-pointer">
            <Plus />
            <span>Tambah Sponsor</span>
          </Button>
        </div>

        {loadingItems ? (
          <p className="py-6 text-xs text-muted-foreground text-center">
            Memuat daftar sponsor...
          </p>
        ) : items.length === 0 ? (
          <AdminEmptyState
            icon={Handshake}
            title="Belum Ada Sponsor"
            description="Tambahkan logo sponsor atau mitra pendukung yang berpartisipasi."
            actionLabel="Tambah Sponsor"
            onAction={openAddModal}
          />
        ) : (
          <div className="divide-y rounded-lg border bg-muted/20">
            {items.map((item, idx) => {
              const displayName = parseSponsorDisplayName(item.name);
              const publicUrl = getSponsorPublicUrl(storagePrefix, item.name, cacheBust);

              return (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-micro font-mono text-muted-foreground w-5 text-center tabular-nums">
                      {idx + 1}
                    </span>
                    <div className="size-9 rounded-md bg-background border p-1 flex items-center justify-center shrink-0">
                      <Image
                        src={publicUrl}
                        alt={displayName}
                        width={36}
                        height={36}
                        unoptimized
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <span className="text-xs font-semibold text-foreground truncate">
                      {displayName}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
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
                      onClick={() => setPendingDeleteSponsor(item.name)}
                      aria-label={`Hapus sponsor ${displayName}`}
                      title="Hapus Sponsor"
                      className="cursor-pointer"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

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
          open={Boolean(pendingDeleteSponsor)}
          onOpenChange={(open) => !open && setPendingDeleteSponsor(null)}
          title={`Hapus sponsor "${parseSponsorDisplayName(pendingDeleteSponsor || '')}"?`}
          description="Logo mitra sponsor akan dihapus dari penyimpanan pementasan ini."
          confirmLabel="Hapus Sponsor"
          onConfirm={executeDeleteSponsor}
        />
      </CardContent>
    </Card>
  );
}
