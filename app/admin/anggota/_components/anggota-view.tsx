'use client';

import { supabase } from '@/lib/supabase';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Award, Layers, Users } from 'lucide-react';
import { toast } from 'sonner';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { UPLOAD_LIMITS } from '@/lib/config/limits';
import {
  cropImageToSquare,
  formatBytesToReadable,
  type SquareCropFocus,
} from '@/lib/image-crop';
import {
  formatGenerationBadge,
  getAvailableGenerations,
  getLatestGeneration,
  parseGenerationInput,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import { Card } from '@/components/ui/card';
import { AdminStatStrip, ConfirmAlertDialog, ImageCropperDialog } from '@/app/admin/_components';
import { AnggotaToolbar } from './anggota-toolbar';
import { AnggotaList } from './anggota-list';
import { AnggotaAdd } from './anggota-add';
import type { CastMember } from './types';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_POSITION = 'Anggota';

export function AnggotaView() {
  const [masterCast, setMasterCast] = useState<CastMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedGeneration, setSelectedGeneration] = useState('all');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<CastMember | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [generationInput, setGenerationInput] = useState('1');
  const [positionInput, setPositionInput] = useState(DEFAULT_POSITION);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pendingCropAvatarFile, setPendingCropAvatarFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [cropFocus, setCropFocus] = useState<SquareCropFocus>('center');
  const [pendingDeleteMemberId, setPendingDeleteMemberId] = useState<string | null>(null);

  const loadMasterCast = useCallback(async (): Promise<CastMember[]> => {
    let loadedMaster: CastMember[] = [];
    try {
      const { data: dbMembers, error } = await supabase
        .from('members')
        .select('id, name, generation, position, photo_url')
        .order('generation', { ascending: false, nullsFirst: false })
        .order('name', { ascending: true });
      if (error) {
        console.error('Error querying members:', error);
      }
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
              generation?: number | string | null;
              position?: string;
              photoUrl?: string;
            }>;
            const normalized: CastMember[] = parsed.map((m) => ({
              id: UUID_REGEX.test(m.id) ? m.id : crypto.randomUUID(),
              name: m.name,
              generation: parseGenerationInput(m.generation),
              position: m.position || DEFAULT_POSITION,
              photoUrl: m.photoUrl || '',
            }));
            for (const item of normalized) {
              await supabase.from('members').upsert({
                id: item.id,
                name: item.name,
                generation: item.generation ?? null,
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
    return sortMembersByGenerationAndName(loadedMaster, 'desc');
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

  const availableGenerations = useMemo(
    () => getAvailableGenerations(masterCast),
    [masterCast]
  );
  const latestGeneration = useMemo(
    () => getLatestGeneration(masterCast),
    [masterCast]
  );
  const hasUnassignedGeneration = useMemo(
    () => masterCast.some((member) => parseGenerationInput(member.generation) === null),
    [masterCast]
  );

  const revokePreviewBlob = (url: string | null) => {
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) {
      setPendingCropAvatarFile(file);
    }
  };

  const closeFormModal = () => {
    revokePreviewBlob(previewUrl);
    setSelectedFile(null);
    setIsFormOpen(false);
  };

  const openAddModal = () => {
    revokePreviewBlob(previewUrl);
    setEditingMember(null);
    setNameInput('');
    setGenerationInput(latestGeneration ? String(latestGeneration) : '1');
    setPositionInput(DEFAULT_POSITION);
    setSelectedFile(null);
    setPreviewUrl(null);
    setCropFocus('center');
    setIsFormOpen(true);
  };

  const openEditModal = (member: CastMember) => {
    revokePreviewBlob(previewUrl);
    setEditingMember(member);
    setNameInput(member.name);
    setGenerationInput(member.generation ? String(member.generation) : '');
    setPositionInput(member.position || DEFAULT_POSITION);
    setSelectedFile(null);
    setPreviewUrl(member.photoUrl || null);
    setCropFocus('center');
    setIsFormOpen(true);
  };

  const handleSaveMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;

    const parsedGeneration = parseGenerationInput(generationInput);
    if (!parsedGeneration) {
      toast.error('Keturunan wajib diisi angka angkatan minimal 1 (contoh: 16).');
      return;
    }

    setSaving(true);
    try {
      const memberId =
        editingMember && UUID_REGEX.test(editingMember.id)
          ? editingMember.id
          : crypto.randomUUID();
      let photoUrl = editingMember ? editingMember.photoUrl : '';

      if (selectedFile) {
        let uploadBody: File | Blob = selectedFile;
        let fileExt = selectedFile.name.split('.').pop() || 'webp';
        let contentType: string | undefined = selectedFile.type || undefined;

        if (selectedFile.type !== 'image/webp') {
          try {
            const cropped = await cropImageToSquare(selectedFile, {
              size: 800,
              focus: cropFocus,
            });
            uploadBody = cropped.blob;
            fileExt = cropped.extension;
            contentType = cropped.contentType;
          } catch (cropErr) {
            console.warn('Square crop fallback ke file asli:', cropErr);
          }
        }

        const filePath = `global/cast-avatars/${memberId}.${fileExt}`;
        const { error: uploadError } = await supabase.storage
          .from('assets')
          .upload(filePath, uploadBody, {
            upsert: true,
            cacheControl: '3600',
            contentType,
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
        generation: parsedGeneration,
        position: trimmedPosition,
        photoUrl: photoUrl || '',
      };

      const { error: dbError } = await supabase.from('members').upsert({
        id: memberId,
        name: updatedMember.name,
        generation: parsedGeneration,
        photo_url: updatedMember.photoUrl || null,
        position: trimmedPosition,
      });

      if (dbError) {
        throw dbError;
      }

      const rawList = editingMember
        ? masterCast.map((m) => (m.id === editingMember.id ? updatedMember : m))
        : [...masterCast, updatedMember];
      const newMasterList = sortMembersByGenerationAndName(rawList, 'desc');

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
      closeFormModal();
      void revalidatePublicContent('members');
      toast.success(
        editingMember
          ? 'Data anggota keturunan berhasil diperbarui!'
          : 'Anggota keturunan baru berhasil ditambahkan!'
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

  const handleDeleteMember = (id: string) => {
    setPendingDeleteMemberId(id);
  };

  const executeDeleteMember = async () => {
    if (!pendingDeleteMemberId) return;
    const id = pendingDeleteMemberId;

    try {
      if (UUID_REGEX.test(id)) {
        const { error: dbError } = await supabase
          .from('members')
          .delete()
          .eq('id', id);
        if (dbError) throw dbError;
      }

      const newMasterList = sortMembersByGenerationAndName(
        masterCast.filter((m) => m.id !== id),
        'desc'
      );
      const jsonBlob = new Blob([JSON.stringify(newMasterList, null, 2)], {
        type: 'application/json',
      });
      await supabase.storage
        .from('assets')
        .upload('global/cast_members.json', jsonBlob, { upsert: true });

      setMasterCast(newMasterList);
      void revalidatePublicContent('members');
      toast.success('Anggota berhasil dihapus.');
    } catch (err: unknown) {
      toast.error(
        'Gagal menghapus anggota: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    }
  };

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Anggota"
        items={[
          { label: 'Total Anggota', value: masterCast.length, icon: Users },
          {
            label: 'Keturunan Terbaru',
            value: latestGeneration ? formatGenerationBadge(latestGeneration) : '-',
            icon: Award,
          },
          {
            label: 'Jumlah Keturunan',
            value: availableGenerations.length,
            icon: Layers,
          },
        ]}
      />

      <AnggotaToolbar
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        selectedGeneration={selectedGeneration}
        setSelectedGeneration={setSelectedGeneration}
        availableGenerations={availableGenerations}
        hasUnassigned={hasUnassignedGeneration}
        onAddMember={openAddModal}
      />

      <Card className="overflow-hidden py-0">
        <AnggotaList
          members={masterCast}
          loading={loading}
          searchQuery={searchQuery}
          selectedGeneration={selectedGeneration}
          onResetSearch={() => {
            setSearchQuery('');
            setSelectedGeneration('all');
          }}
          onEditMember={openEditModal}
          onDeleteMember={handleDeleteMember}
          onAddMember={openAddModal}
        />
      </Card>

      <AnggotaAdd
        isOpen={isFormOpen}
        onClose={closeFormModal}
        editingMember={editingMember}
        nameInput={nameInput}
        setNameInput={setNameInput}
        generationInput={generationInput}
        setGenerationInput={setGenerationInput}
        positionInput={positionInput}
        setPositionInput={setPositionInput}
        previewUrl={previewUrl}
        cropFocus={cropFocus}
        setCropFocus={setCropFocus}
        hasNewFile={Boolean(selectedFile)}
        onFileChange={handleFileChange}
        onSave={handleSaveMember}
        saving={saving}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteMemberId)}
        onOpenChange={(open) => !open && setPendingDeleteMemberId(null)}
        title={`Hapus anggota "${
          masterCast.find((m) => m.id === pendingDeleteMemberId)?.name || 'ini'
        }"?`}
        description="Anggota akan dihapus dari Keturunan Dekik dan penugasannya pada pementasan juga akan terhapus."
        confirmLabel="Hapus Anggota"
        onConfirm={executeDeleteMember}
      />

      <ImageCropperDialog
        file={pendingCropAvatarFile}
        title="Crop & Kompress Foto Anggota (1:1)"
        aspectPresets={[
          {
            id: '1:1',
            label: '1:1 Square',
            ratio: 1,
            targetWidth: UPLOAD_LIMITS.memberMaxDimension,
            targetHeight: UPLOAD_LIMITS.memberMaxDimension,
          },
        ]}
        initialAspectId="1:1"
        maxDimension={UPLOAD_LIMITS.memberMaxDimension}
        preferredFormat="webp"
        quality={0.9}
        onClose={() => setPendingCropAvatarFile(null)}
        onConfirm={(result) => {
          revokePreviewBlob(previewUrl);
          setSelectedFile(result.file);
          setPreviewUrl(URL.createObjectURL(result.file));
          setCropFocus('center');
          setPendingCropAvatarFile(null);
          toast.success(
            `Foto siap (${formatBytesToReadable(result.originalSize)} → ${formatBytesToReadable(result.compressedSize)})`,
          );
        }}
      />
    </div>
  );
}
