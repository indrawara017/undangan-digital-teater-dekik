import { supabase } from '@/lib/supabase';
import { compressImageFile } from '@/lib/image-crop';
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

async function prepareSponsorUpload(file: File): Promise<{
  body: File | Blob;
  ext: string;
  contentType?: string;
}> {
  let body: File | Blob = file;
  let ext = file.name.split('.').pop() || 'png';
  let contentType: string | undefined = file.type || undefined;

  if (file.type !== 'image/svg+xml' && file.type !== 'image/gif') {
    try {
      const compressed = await compressImageFile(file, {
        maxDimension: 1200,
        quality: 0.9,
        preferredFormat: 'webp',
      });
      body = compressed.blob;
      ext = compressed.extension;
      contentType = compressed.contentType;
    } catch (err) {
      console.warn('Sponsor compression fallback:', err);
    }
  }

  return { body, ext, contentType };
}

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
      const prepared = await prepareSponsorUpload(file);
      const fileWithNewExt = `${safeName}---${Date.now()}.${prepared.ext}`;
      const { error: uploadErr } = await supabase.storage
        .from('assets')
        .upload(`${storagePrefix}/${fileWithNewExt}`, prepared.body, {
          cacheControl: '3600',
          contentType: prepared.contentType,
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

  const prepared = await prepareSponsorUpload(file);
  const filePath = `${storagePrefix}/${safeName}---${Date.now()}.${prepared.ext}`;
  const { error } = await supabase.storage
    .from('assets')
    .upload(filePath, prepared.body, {
      cacheControl: '3600',
      contentType: prepared.contentType,
    });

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
