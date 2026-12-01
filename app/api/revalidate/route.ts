import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { apiError, withAdminAuth } from '@/lib/api';
import { resetGlobalConfigCache } from '@/lib/config';
import { resetPublicDataCaches } from '@/lib/public-data';

export const POST = withAdminAuth(async () => {
  try {
    resetGlobalConfigCache();
    resetPublicDataCaches();

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/events');
    revalidatePath('/events/[slug]', 'page');
    revalidatePath('/events/[slug]/checkout', 'page');
    revalidatePath('/merchandise');
    revalidatePath('/merchandise/[slug]', 'page');
    revalidatePath('/galeri');
    revalidatePath('/tentang');
    revalidatePath('/keturunan');
    revalidatePath('/faq');
    revalidatePath('/undangan/[slug]', 'page');
    revalidatePath('/sitemap.xml');

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[Revalidate API Error]:', err);
    return apiError('REVALIDATE_FAILED', 'Gagal menyegarkan cache publik.', 500);
  }
});
