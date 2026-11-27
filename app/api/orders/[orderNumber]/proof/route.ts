import { NextRequest, NextResponse } from 'next/server';
import { getGlobalAssetUrl } from '@/lib/assets';
import { checkRateLimit, extractClientIp, getServerDbClient } from '@/lib/supabase-server';

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ORDER_NUMBER_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

/**
 * Validasi magic bytes file gambar agar tidak bergantung pada ekstensi nama file atau header Content-Type.
 */
function detectImageExtension(buf: Uint8Array): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;

  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'jpg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'png';
  }

  // WebP: "RIFF" .... "WEBP"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return 'webp';
  }

  return null;
}

export async function POST(
  req: Request | NextRequest,
  context: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const ip = extractClientIp(req.headers);
    if (!checkRateLimit('upload-proof', ip, 12, 60000)) {
      return NextResponse.json(
        { success: false, error: 'Terlalu banyak percobaan unggah. Mohon tunggu sejenak.' },
        { status: 429 }
      );
    }

    const { orderNumber } = await context.params;
    const cleanOrderNumber = (orderNumber || '').trim();
    if (!ORDER_NUMBER_REGEX.test(cleanOrderNumber)) {
      return NextResponse.json(
        { success: false, error: 'Nomor pesanan tidak valid.' },
        { status: 400 }
      );
    }

    const formData = await req.formData().catch(() => null);
    if (!formData) {
      return NextResponse.json(
        { success: false, error: 'Payload form-data tidak valid.' },
        { status: 400 }
      );
    }

    const fileEntry = formData.get('file');
    if (
      !fileEntry ||
      typeof fileEntry !== 'object' ||
      typeof fileEntry.arrayBuffer !== 'function' ||
      fileEntry.size === 0
    ) {
      return NextResponse.json(
        { success: false, error: 'File bukti pembayaran wajib dilampirkan.' },
        { status: 400 }
      );
    }

    if (fileEntry.size > MAX_FILE_SIZE_BYTES) {
      return NextResponse.json(
        { success: false, error: 'Ukuran file bukti pembayaran maksimal 5 MB.' },
        { status: 400 }
      );
    }

    const arrayBuffer = await fileEntry.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const detectedExt = detectImageExtension(bytes);

    if (!detectedExt) {
      return NextResponse.json(
        { success: false, error: 'Format file harus berupa gambar JPG, PNG, atau WebP yang valid.' },
        { status: 400 }
      );
    }

    const db = getServerDbClient();

    const { data: order, error: orderErr } = await db
      .from('orders')
      .select('id, order_number, payment_status, expires_at')
      .eq('order_number', cleanOrderNumber)
      .maybeSingle();

    if (orderErr || !order) {
      return NextResponse.json(
        { success: false, error: 'Pesanan tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (order.payment_status !== 'pending') {
      return NextResponse.json(
        {
          success: false,
          error: `Bukti pembayaran hanya dapat diunggah untuk pesanan berstatus pending (status saat ini: ${order.payment_status}).`,
        },
        { status: 400 }
      );
    }

    if (order.expires_at && new Date(order.expires_at).getTime() <= Date.now()) {
      return NextResponse.json(
        { success: false, error: 'Batas waktu pembayaran untuk pesanan ini telah kedaluwarsa.' },
        { status: 400 }
      );
    }

    const mimeType =
      detectedExt === 'jpg' ? 'image/jpeg' : detectedExt === 'png' ? 'image/png' : 'image/webp';
    const path = `payment-proofs/${order.id}/bukti-${Date.now()}.${detectedExt}`;

    const { error: uploadErr } = await db.storage.from('assets').upload(path, bytes, {
      contentType: mimeType,
      upsert: true,
      cacheControl: '3600',
    });

    if (uploadErr) {
      console.error('[Proof Upload Storage Error]:', uploadErr);
      return NextResponse.json(
        { success: false, error: 'Gagal menyimpan file bukti pembayaran ke penyimpanan.' },
        { status: 500 }
      );
    }

    const proofUrl = getGlobalAssetUrl(path);
    const { data: updated, error: updateErr } = await db
      .from('orders')
      .update({ payment_proof_url: proofUrl })
      .eq('id', order.id)
      .eq('payment_status', 'pending')
      .select('id, payment_proof_url')
      .maybeSingle();

    if (updateErr || !updated) {
      return NextResponse.json(
        { success: false, error: 'Gagal memperbarui status bukti pembayaran pesanan.' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      payment_proof_url: proofUrl,
    });
  } catch (err) {
    console.error('[Proof Upload API Error]:', err);
    return NextResponse.json(
      { success: false, error: 'Terjadi kesalahan saat mengunggah bukti pembayaran.' },
      { status: 500 }
    );
  }
}
