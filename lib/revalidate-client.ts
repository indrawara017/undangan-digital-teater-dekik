import { supabase } from '@/lib/supabase';

/**
 * Memicu invalidasi cache server (in-memory + ISR Next.js) setelah admin
 * menyimpan atau menghapus data yang tampil di halaman publik.
 */
export async function revalidatePublicContent(): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;
    if (!token) return;

    await fetch('/api/revalidate', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  } catch {
    // Abaikan kegagalan ringan agar tidak menghalangi alur UI admin
  }
}
