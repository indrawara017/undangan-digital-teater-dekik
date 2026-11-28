import { supabase } from '@/lib/supabase';
import type { StorageFileItem } from '@/lib/types';

export const GLOBAL_SPONSORS_PREFIX = 'global/sponsors';

export function getSponsorStoragePrefix(scope?: string | null): string {
  if (!scope || scope === 'global') return GLOBAL_SPONSORS_PREFIX;
  return `${scope}/sponsors`;
}

export function isSponsorStorageFile(file: Pick<StorageFileItem, 'name'>): boolean {
  return file.name !== '.emptyFolderPlaceholder' && file.name !== '.emptyFolder';
}

export function sanitizeSponsorSafeName(name: string): string {
  return name.trim().replace(/[^a-zA-Z0-9 ]/g, '').substring(0, 30) || 'sponsor';
}

export function getSponsorPublicUrl(
  storagePrefix: string,
  fileName: string,
  cacheBust?: number | string,
): string {
  if (!storagePrefix || !fileName) return '';
  const base = supabase.storage
    .from('assets')
    .getPublicUrl(`${storagePrefix}/${fileName}`).data.publicUrl;
  return cacheBust ? `${base}?t=${cacheBust}` : base;
}

export async function listSponsorsByPrefix(
  storagePrefix: string,
): Promise<StorageFileItem[]> {
  if (!storagePrefix) return [];
  const { data } = await supabase.storage.from('assets').list(storagePrefix);
  return (data || []).filter(isSponsorStorageFile);
}

export interface SaveSponsorAssetParams {
  storagePrefix: string;
  name: string;
  file?: File | null;
  editingFileName?: string | null;
}

export type SaveSponsorAssetResult =
  | { ok: true; action: 'created' | 'updated' | 'renamed' | 'unchanged' }
  | { ok: false; message: string };

export async function saveSponsorAsset({
  storagePrefix,
  name,
  file,
  editingFileName,
}: SaveSponsorAssetParams): Promise<SaveSponsorAssetResult> {
  if (!storagePrefix) {
    return { ok: false, message: 'Cakupan penyimpanan sponsor belum dipilih.' };
  }

  const trimmed = name.trim();
  if (!trimmed) {
    return { ok: false, message: 'Silakan masukkan nama sponsor.' };
  }

  const safeName = sanitizeSponsorSafeName(trimmed);

  if (editingFileName) {
    const currentDisplayName = editingFileName.split('---')[0];

    if (file) {
      const newExt = file.name.split('.').pop() || 'png';
      const fileWithNewExt = `${safeName}---${Date.now()}.${newExt}`;
      const { error: uploadErr } = await supabase.storage
        .from('assets')
        .upload(`${storagePrefix}/${fileWithNewExt}`, file, {
          cacheControl: '3600',
        });

      if (uploadErr) {
        return {
          ok: false,
          message: `Gagal mengunggah logo baru: ${uploadErr.message}`,
        };
      }

      await supabase.storage
        .from('assets')
        .remove([`${storagePrefix}/${editingFileName}`]);
      return { ok: true, action: 'updated' };
    }

    if (currentDisplayName !== safeName) {
      const ext = editingFileName.split('.').pop() || 'png';
      const newFileName = `${safeName}---${Date.now()}.${ext}`;
      const { error: moveErr } = await supabase.storage
        .from('assets')
        .move(`${storagePrefix}/${editingFileName}`, `${storagePrefix}/${newFileName}`);

      if (moveErr) {
        return {
          ok: false,
          message: `Gagal mengubah nama sponsor: ${moveErr.message}`,
        };
      }
      return { ok: true, action: 'renamed' };
    }

    return { ok: true, action: 'unchanged' };
  }

  if (!file) {
    return { ok: false, message: 'Silakan pilih file logo sponsor.' };
  }

  const ext = file.name.split('.').pop() || 'png';
  const filePath = `${storagePrefix}/${safeName}---${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('assets')
    .upload(filePath, file, { cacheControl: '3600' });

  if (error) {
    return { ok: false, message: `Gagal menambahkan sponsor: ${error.message}` };
  }

  return { ok: true, action: 'created' };
}

export async function deleteSponsorAsset(
  storagePrefix: string,
  fileName: string,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const { error } = await supabase.storage
    .from('assets')
    .remove([`${storagePrefix}/${fileName}`]);

  if (error) {
    return { ok: false, message: `Gagal menghapus sponsor: ${error.message}` };
  }
  return { ok: true };
}
