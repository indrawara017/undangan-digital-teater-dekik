import { supabase } from '@/lib/supabase';
import { normalizeCacheTags, type CacheTag } from '@/lib/cache-tags';

/**
 * Memicu invalidasi cache server (in-memory + tag & ISR Next.js) setelah admin
 * menyimpan atau menghapus data yang tampil di halaman publik.
 */
export async function revalidatePublicContent(
  tags?: CacheTag | readonly CacheTag[],
): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return;

    const normalizedTags = tags ? normalizeCacheTags(tags) : undefined;

    await fetch('/api/revalidate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(normalizedTags ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(normalizedTags ? { body: JSON.stringify({ tags: normalizedTags }) } : {}),
    });
  } catch {
    // Abaikan kegagalan ringan agar tidak menghalangi alur UI admin
  }
}

/**
 * Menjalankan operasi penyimpanan/mutasi data lalu memicu revalidasi tag domain
 * terkait apabila mutasi berhasil tanpa error.
 */
export async function mutateAndRevalidate<T>(
  mutation: () => Promise<T>,
  tags: CacheTag | readonly CacheTag[],
): Promise<T> {
  const result = await mutation();
  await revalidatePublicContent(tags);
  return result;
}
