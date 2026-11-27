import crypto from 'node:crypto';

export interface TicketPayload {
  v: 1;
  t: 'pub' | 'vip';
  id: string;
  c: string;
  e: string;
}

let warnedDevSecret = false;

/**
 * Mengambil secret server untuk penandatanganan & verifikasi QR tiket.
 * Di production wajib mengonfigurasi QR_SECRET (atau SUPABASE_SERVICE_ROLE_KEY) — fail-closed.
 */
export function getQrSecret(): string {
  const configured = process.env.QR_SECRET?.trim() || process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (configured) {
    return configured;
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('QR_SECRET wajib dikonfigurasi di environment production');
  }

  if (!warnedDevSecret) {
    warnedDevSecret = true;
    console.warn(
      '[Security Warning] QR_SECRET belum disetel. Menggunakan dev-only secret (tidak berlaku di production).'
    );
  }

  return 'dev-only-teater-dekik-qr-secret';
}

/**
 * Menandatangani payload tiket menggunakan HMAC-SHA256 (256-bit).
 * Mengembalikan token format: [encodedPayloadBase64Url].[signatureBase64Url]
 */
export function signTicketPayload(payload: TicketPayload, secret: string): string {
  if (!secret || secret.trim() === '') {
    throw new Error('QR_SECRET wajib disetel untuk menandatangani tiket');
  }

  const payloadStr = JSON.stringify(payload);
  const encodedPayload = Buffer.from(payloadStr, 'utf8').toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

/**
 * Memverifikasi integritas token tiket.
 * Menjamin 0-throw RangeError dengan memvalidasi kesamaan panjang buffer byte sebelum timingSafeEqual.
 */
export function verifyTicketPayload(
  rawToken: string,
  secret: string
): { valid: boolean; payload?: TicketPayload; error?: string } {
  if (!rawToken || !secret) {
    return { valid: false, error: 'Token atau secret tidak boleh kosong' };
  }

  const trimmed = rawToken.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 2) {
    return { valid: false, error: 'Format token tidak valid (wajib format: payload.signature)' };
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return { valid: false, error: 'Komponen token tidak lengkap' };
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expectedSignature, 'utf8');

  // Wajib periksa panjang buffer terlebih dahulu untuk mencegah pelemparan RangeError oleh timingSafeEqual
  if (sigBuf.length !== expBuf.length) {
    return { valid: false, error: 'Panjang tanda tangan kriptografis tidak sesuai' };
  }

  if (!crypto.timingSafeEqual(sigBuf, expBuf)) {
    return { valid: false, error: 'Tanda tangan kriptografis tidak valid atau palsu' };
  }

  try {
    const jsonStr = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(jsonStr) as TicketPayload;

    if (
      parsed.v !== 1 ||
      !parsed.id ||
      (parsed.t !== 'pub' && parsed.t !== 'vip') ||
      !parsed.c ||
      !parsed.e
    ) {
      return { valid: false, error: 'Payload tidak memenuhi skema versi 1 yang valid' };
    }

    return { valid: true, payload: parsed };
  } catch {
    return { valid: false, error: 'Gagal mendecode struktur data payload JSON' };
  }
}
