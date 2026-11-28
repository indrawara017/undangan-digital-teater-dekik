import { revalidatePath } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { resetGlobalConfigCache } from '@/lib/config';
import { resetPublicDataCaches } from '@/lib/public-data';
import { verifyAdminAccess } from '@/lib/supabase-server';

export async function POST(req: Request | NextRequest) {
  try {
    const authHeader = req.headers.get('authorization');
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Sesi admin diperlukan.' },
        { status: 401 }
      );
    }

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser(token);
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized: Token tidak valid.' },
        { status: 401 }
      );
    }

    const adminCheck = await verifyAdminAccess(user);
    if (!adminCheck.allowed) {
      return NextResponse.json(
        { success: false, error: `Forbidden: ${adminCheck.reason || 'Akses ditolak.'}` },
        { status: 403 }
      );
    }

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
    return NextResponse.json(
      { success: false, error: 'Gagal menyegarkan cache publik.' },
      { status: 500 }
    );
  }
}
