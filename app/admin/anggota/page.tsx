'use client';

import { supabase } from '@/lib/supabase';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Card } from '@/components/ui/card';
import { AnggotaToolbar, AnggotaList, AnggotaAdd, CastMember } from './_components';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_POSITION = 'Anggota Teater Dekik';

export default function AnggotaPage() {
  const [masterCast, setMasterCast] = useState<CastMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<CastMember | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [positionInput, setPositionInput] = useState(DEFAULT_POSITION);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const loadMasterCast = useCallback(async (): Promise<CastMember[]> => {
    let loadedMaster: CastMember[] = [];
    try {
      const { data: dbMembers, error } = await supabase
        .from('members')
        .select('id, name, position, photo_url')
        .order('name', { ascending: true });
      if (error) {
        console.error('Error querying members:', error);
      }
      if (dbMembers && dbMembers.length > 0) {
        loadedMaster = dbMembers.map(
          (m: {
            id: string;
            name: string;
            position?: string | null;
            photo_url?: string | null;
          }) => ({
            id: m.id,
            name: m.name,
            position: m.position || DEFAULT_POSITION,
            photoUrl: m.photo_url || '',
          })
        );
      } else {
        const { data: masterData } = await supabase.storage
          .from('assets')
          .download('global/cast_members.json');
        if (masterData) {
          try {
            const text = await masterData.text();
            const parsed = JSON.parse(text) as Array<{
              id: string;
              name: string;
              position?: string;
              photoUrl?: string;
            }>;
            const normalized: CastMember[] = parsed.map((m) => ({
              id: UUID_REGEX.test(m.id) ? m.id : crypto.randomUUID(),
              name: m.name,
              position: m.position || DEFAULT_POSITION,
              photoUrl: m.photoUrl || '',
            }));
            for (const item of normalized) {
              await supabase.from('members').upsert({
                id: item.id,
                name: item.name,
                photo_url: item.photoUrl || null,
                position: item.position || DEFAULT_POSITION,
              });
            }
            loadedMaster = normalized;
          } catch {}
        }
      }
    } catch (err) {
      console.error('Error loading anggota data:', err);
    }
    return loadedMaster;
  }, []);

  useEffect(() => {
    let active = true;
    loadMasterCast().then((loadedMaster) => {
      if (!active) return;
      setMasterCast(loadedMaster);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [loadMasterCast]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
    }
  };

  const openAddModal = () => {
    setEditingMember(null);
    setNameInput('');
    setPositionInput(DEFAULT_POSITION);
    setSelectedFile(null);
    setPreviewUrl(null);
    setIsFormOpen(true);
  };

  const openEditModal = (member: CastMember) => {
    setEditingMember(member);
    setNameInput(member.name);
    setPositionInput(member.position || DEFAULT_POSITION);
    setSelectedFile(null);
    setPreviewUrl(member.photoUrl || null);
    setIsFormOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    setSaving(true);
    try {
      const memberId =
        editingMember && UUID_REGEX.test(editingMember.id)
          ? editingMember.id
          : crypto.randomUUID();
      let photoUrl = editingMember ? editingMember.photoUrl : '';

      if (selectedFile) {
        const fileExt = selectedFile.name.split('.').pop();
        const filePath = `global/cast-avatars/${memberId}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('assets')
          .upload(filePath, selectedFile, {
            upsert: true,
            cacheControl: '3600',
          });

        if (uploadError) {
          toast.error('Gagal mengunggah foto profil: ' + uploadError.message);
          setSaving(false);
          return;
        }

        photoUrl =
          supabase.storage.from('assets').getPublicUrl(filePath).data.publicUrl +
          `?t=${Date.now()}`;
      }

      const trimmedPosition = positionInput.trim() || DEFAULT_POSITION;
      const updatedMember: CastMember = {
        id: memberId,
        name: nameInput.trim(),
        position: trimmedPosition,
        photoUrl: photoUrl || '',
      };

      const { error: dbError } = await supabase.from('members').upsert({
        id: memberId,
        name: updatedMember.name,
        photo_url: updatedMember.photoUrl || null,
        position: trimmedPosition,
      });

      if (dbError) {
        throw dbError;
      }

      let newMasterList: CastMember[] = [];
      if (editingMember) {
        newMasterList = masterCast.map((m) =>
          m.id === editingMember.id ? updatedMember : m
        );
      } else {
        newMasterList = [...masterCast, updatedMember];
      }

      const jsonBlob = new Blob([JSON.stringify(newMasterList, null, 2)], {
        type: 'application/json',
      });
      const { error: jsonError } = await supabase.storage
        .from('assets')
        .upload('global/cast_members.json', jsonBlob, { upsert: true });

      if (jsonError) {
        console.warn('Backup cast_members.json notice:', jsonError.message);
      }

      setMasterCast(newMasterList);
      setIsFormOpen(false);
      void revalidatePublicContent();
      toast.success(
        editingMember
          ? 'Data anggota berhasil diperbarui!'
          : 'Anggota baru berhasil ditambahkan!'
      );
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan anggota: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteMember = async (id: string) => {
    if (
      !confirm(
        'Hapus anggota ini dari Keturunan Dekik? Penugasan pada pementasan juga akan terhapus.'
      )
    ) {
      return;
    }

    try {
      if (UUID_REGEX.test(id)) {
        const { error: dbError } = await supabase
          .from('members')
          .delete()
          .eq('id', id);
        if (dbError) throw dbError;
      }

      const newMasterList = masterCast.filter((m) => m.id !== id);
      const jsonBlob = new Blob([JSON.stringify(newMasterList, null, 2)], {
        type: 'application/json',
      });
      await supabase.storage
        .from('assets')
        .upload('global/cast_members.json', jsonBlob, { upsert: true });

      setMasterCast(newMasterList);
      void revalidatePublicContent();
      toast.success('Anggota berhasil dihapus.');
    } catch (err: unknown) {
      toast.error(
        'Gagal menghapus anggota: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-10">
      <AnggotaToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        totalMembers={masterCast.length}
        onAddMember={openAddModal}
      />

      <Card className="overflow-hidden py-0">
        <AnggotaList
          members={masterCast}
          loading={loading}
          searchQuery={searchQuery}
          onResetSearch={() => setSearchQuery('')}
          onEditMember={openEditModal}
          onDeleteMember={handleDeleteMember}
          onAddMember={openAddModal}
        />
      </Card>

      <AnggotaAdd
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        editingMember={editingMember}
        nameInput={nameInput}
        setNameInput={setNameInput}
        positionInput={positionInput}
        setPositionInput={setPositionInput}
        previewUrl={previewUrl}
        onFileChange={handleFileChange}
        onSave={handleSaveMember}
        saving={saving}
      />
    </div>
  );
}
