'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { Plus, Trash2, Edit2, Handshake } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AdminEmptyState } from '@/app/admin/_components';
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
  const [sponsorNameInput, setSponsorNameInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const loadSponsors = useCallback(async () => {
    const { data } = await supabase.storage.from('assets').list(`${eventId}/sponsors`);
    return (data || []).filter(
      (f) => f.name !== '.emptyFolderPlaceholder' && f.name !== '.emptyFolder'
    );
  }, [eventId]);

  const refreshSponsors = useCallback(async () => {
    const filtered = await loadSponsors();
    setItems(filtered);
    setLoadingItems(false);
  }, [loadSponsors]);

  useEffect(() => {
    if (!eventId) return;
    let active = true;
    loadSponsors().then((filtered) => {
      if (!active) return;
      setItems(filtered);
      setLoadingItems(false);
    });
    return () => {
      active = false;
    };
  }, [eventId, loadSponsors]);

  const openAddModal = () => {
    setEditingItemName(null);
    setSponsorNameInput('');
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const openEditModal = (fileName: string) => {
    const displayName = fileName.split('---')[0];
    setEditingItemName(fileName);
    setSponsorNameInput(displayName);
    setSelectedFile(null);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!eventId || !sponsorNameInput.trim()) {
      toast.error('Silakan masukkan nama sponsor.');
      return;
    }

    setSaving(true);
    const safeName =
      sponsorNameInput.trim().replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 30) || 'sponsor';

    if (editingItemName) {
      const currentDisplayName = editingItemName.split('---')[0];
      const ext = editingItemName.split('.').pop();
      const newFileName = `${safeName}---${Date.now()}.${ext}`;

      if (selectedFile) {
        const newExt = selectedFile.name.split('.').pop();
        const fileWithNewExt = `${safeName}---${Date.now()}.${newExt}`;
        const { error: uploadErr } = await supabase.storage
          .from('assets')
          .upload(`${eventId}/sponsors/${fileWithNewExt}`, selectedFile, {
            cacheControl: '3600',
          });

        if (uploadErr) {
          toast.error('Gagal mengunggah logo baru: ' + uploadErr.message);
          setSaving(false);
          return;
        }

        await supabase.storage
          .from('assets')
          .remove([`${eventId}/sponsors/${editingItemName}`]);
        toast.success('Sponsor dan logo berhasil diperbarui!');
      } else if (currentDisplayName !== safeName) {
        const { error: moveErr } = await supabase.storage
          .from('assets')
          .move(`${eventId}/sponsors/${editingItemName}`, `${eventId}/sponsors/${newFileName}`);

        if (moveErr) {
          toast.error('Gagal mengubah nama sponsor: ' + moveErr.message);
          setSaving(false);
          return;
        }
        toast.success('Nama sponsor berhasil diperbarui!');
      }

      setCacheBust((c) => c + 1);
      void revalidatePublicContent();
      void refreshSponsors();
      setIsModalOpen(false);
    } else {
      if (!selectedFile) {
        toast.error('Silakan pilih file logo sponsor.');
        setSaving(false);
        return;
      }

      const ext = selectedFile.name.split('.').pop();
      const filePath = `${eventId}/sponsors/${safeName}---${Date.now()}.${ext}`;

      const { error } = await supabase.storage
        .from('assets')
        .upload(filePath, selectedFile, { cacheControl: '3600' });
      if (error) {
        toast.error('Gagal menambahkan sponsor: ' + error.message);
      } else {
        toast.success(`Sponsor "${sponsorNameInput.trim()}" berhasil ditambahkan!`);
        setCacheBust((c) => c + 1);
        void revalidatePublicContent();
        void refreshSponsors();
        setIsModalOpen(false);
      }
    }

    setSaving(false);
  };

  const handleDelete = async (fileName: string) => {
    const displayName = fileName.split('---')[0];
    if (!confirm(`Hapus sponsor "${displayName}"?`)) return;

    const { error } = await supabase.storage
      .from('assets')
      .remove([`${eventId}/sponsors/${fileName}`]);
    if (error) {
      toast.error('Gagal menghapus sponsor: ' + error.message);
    } else {
      toast.success('Sponsor berhasil dihapus');
      setCacheBust((c) => c + 1);
      void revalidatePublicContent();
      void refreshSponsors();
    }
  };

  return (
    <Card>
      <CardContent className="flex flex-col gap-4 pt-4">
        <div className="flex items-center justify-between gap-4">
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
              const displayName = item.name.split('---')[0];
              const basePublicUrl = supabase.storage
                .from('assets')
                .getPublicUrl(`${eventId}/sponsors/${item.name}`).data.publicUrl;
              const publicUrl = cacheBust ? `${basePublicUrl}?t=${cacheBust}` : basePublicUrl;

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
                      <img
                        src={publicUrl}
                        alt={displayName}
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
                      onClick={() => handleDelete(item.name)}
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

        <Dialog
          open={isModalOpen}
          onOpenChange={(open) => !open && !saving && setIsModalOpen(false)}
        >
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {editingItemName ? 'Ubah Data Sponsor' : 'Tambah Sponsor Baru'}
              </DialogTitle>
              <DialogDescription>
                Masukkan nama mitra sponsor dan unggah file logo beresolusi baik.
              </DialogDescription>
            </DialogHeader>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sponsor-name">Nama Instansi / Mitra Sponsor</Label>
                <Input
                  id="sponsor-name"
                  type="text"
                  placeholder="Contoh: Bank BCA, Telkom Indonesia..."
                  value={sponsorNameInput}
                  onChange={(e) => setSponsorNameInput(e.target.value)}
                  required
                  autoFocus
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sponsor-file">
                  {editingItemName ? 'Ganti File Logo (Opsional)' : 'File Logo Sponsor'}
                </Label>
                <Input
                  id="sponsor-file"
                  type="file"
                  accept="image/png, image/jpeg, image/svg+xml, image/webp"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  required={!editingItemName}
                />
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsModalOpen(false)}
                  disabled={saving}
                  className="cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={
                    saving ||
                    !sponsorNameInput.trim() ||
                    (!editingItemName && !selectedFile)
                  }
                  className="cursor-pointer"
                >
                  {saving ? 'Menyimpan...' : editingItemName ? 'Simpan Perubahan' : 'Simpan Sponsor'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
