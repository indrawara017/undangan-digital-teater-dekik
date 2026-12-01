import { NextResponse } from 'next/server';
import { apiError, withRateLimit } from '@/lib/api';
import { getGlobalAssetUrl } from '@/lib/assets';
import { RATE_LIMITS, UPLOAD_LIMITS } from '@/lib/config/limits';
import { getServerDbClient } from '@/lib/supabase-server';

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

export const POST = withRateLimit(
  RATE_LIMITS.uploadProof,
  async (req, context: { params: Promise<{ orderNumber: string }> }) => {
    try {
      const { orderNumber } = await context.params;
      const cleanOrderNumber = (orderNumber || '').trim();
      if (!ORDER_NUMBER_REGEX.test(cleanOrderNumber)) {
        return apiError('INVALID_ORDER_NUMBER', 'Nomor pesanan tidak valid.', 400);
      }

      const formData = await req.formData().catch(() => null);
      if (!formData) {
        return apiError('INVALID_FORM_DATA', 'Payload form-data tidak valid.', 400);
      }

      const fileEntry = formData.get('file');
      if (
        !fileEntry ||
        typeof fileEntry !== 'object' ||
        typeof fileEntry.arrayBuffer !== 'function' ||
        fileEntry.size === 0
      ) {
        return apiError(
          'FILE_REQUIRED',
          'File bukti pembayaran wajib dilampirkan.',
          400,
        );
      }

      if (fileEntry.size > UPLOAD_LIMITS.proofMaxBytes) {
        return apiError(
          'FILE_TOO_LARGE',
          'Ukuran file bukti pembayaran maksimal 5 MB.',
          400,
        );
      }

      const arrayBuffer = await fileEntry.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);
      const detectedExt = detectImageExtension(bytes);

      if (!detectedExt) {
        return apiError(
          'INVALID_FILE_TYPE',
          'Format file harus berupa gambar JPG, PNG, atau WebP yang valid.',
          400,
        );
      }

      const db = getServerDbClient();

      const { data: order, error: orderErr } = await db
        .from('orders')
        .select('id, order_number, payment_status, expires_at')
        .eq('order_number', cleanOrderNumber)
        .maybeSingle();

      if (orderErr || !order) {
        return apiError('ORDER_NOT_FOUND', 'Pesanan tidak ditemukan.', 404);
      }

      if (order.payment_status !== 'pending') {
        return apiError(
          'ORDER_NOT_PENDING',
          `Bukti pembayaran hanya dapat diunggah untuk pesanan berstatus pending (status saat ini: ${order.payment_status}).`,
          400,
        );
      }

      if (order.expires_at && new Date(order.expires_at).getTime() <= Date.now()) {
        return apiError(
          'ORDER_EXPIRED',
          'Batas waktu pembayaran untuk pesanan ini telah kedaluwarsa.',
          400,
        );
      }

      const mimeType =
        detectedExt === 'jpg'
          ? 'image/jpeg'
          : detectedExt === 'png'
            ? 'image/png'
            : 'image/webp';
      const path = `payment-proofs/${order.id}/bukti-${Date.now()}.${detectedExt}`;

      const { error: uploadErr } = await db.storage.from('assets').upload(path, bytes, {
        contentType: mimeType,
        upsert: true,
        cacheControl: '3600',
      });

      if (uploadErr) {
        console.error('[Proof Upload Storage Error]:', uploadErr);
        return apiError(
          'UPLOAD_FAILED',
          'Gagal menyimpan file bukti pembayaran ke penyimpanan.',
          500,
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
        return apiError(
          'ORDER_UPDATE_FAILED',
          'Gagal memperbarui status bukti pembayaran pesanan.',
          500,
        );
      }

      return NextResponse.json({
        success: true,
        payment_proof_url: proofUrl,
      });
    } catch (err) {
      console.error('[Proof Upload API Error]:', err);
      return apiError(
        'INTERNAL_ERROR',
        'Terjadi kesalahan saat mengunggah bukti pembayaran.',
        500,
      );
    }
  },
);
