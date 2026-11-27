import { describe, it, expect, afterEach, vi } from 'vitest';
import {
  getQrSecret,
  signTicketPayload,
  verifyTicketPayload,
  type TicketPayload,
} from './ticket-crypto';

describe('ticket-crypto module', () => {
  const SECRET = 'test-secret-key-teater-dekik-12345';
  const VALID_PAYLOAD: TicketPayload = {
    v: 1,
    t: 'pub',
    id: 'a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11',
    c: 'TIK-DEKIK-99AB12',
    e: 'e8b15d2a-7140-4bc3-90d1-073c683b5d20',
  };

  it('menghasilkan token dengan format dua bagian [payload].[signature]', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    expect(token).toBeTypeOf('string');
    const parts = token.split('.');
    expect(parts.length).toBe(2);
    expect(parts[0].length).toBeGreaterThan(0);
    // Base64URL HMAC-SHA256 256-bit adalah 43 karakter
    expect(parts[1].length).toBe(43);
  });

  it('memvalidasi token sah dan mengembalikan payload asli secara utuh', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    const result = verifyTicketPayload(token, SECRET);

    expect(result.valid).toBe(true);
    expect(result.payload).toEqual(VALID_PAYLOAD);
    expect(result.error).toBeUndefined();
  });

  it('memvalidasi token untuk tipe tiket VIP', () => {
    const vipPayload: TicketPayload = {
      v: 1,
      t: 'vip',
      id: 'inv-uuid-1234-5678',
      c: 'alumni-budi-santoso',
      e: 'e8b15d2a-7140-4bc3-90d1-073c683b5d20',
    };
    const token = signTicketPayload(vipPayload, SECRET);
    const result = verifyTicketPayload(token, SECRET);

    expect(result.valid).toBe(true);
    expect(result.payload).toEqual(vipPayload);
  });

  it('menolak token jika payload telah dimodifikasi (tampered payload)', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    const [encodedPayload, signature] = token.split('.');

    // Dekode, ubah payload, dan encode ulang tanpa menandatangani ulang
    const parsed = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8'));
    parsed.c = 'TIK-DEKIK-PALSU';
    const tamperedPayload = Buffer.from(JSON.stringify(parsed), 'utf8').toString('base64url');

    const tamperedToken = `${tamperedPayload}.${signature}`;
    const result = verifyTicketPayload(tamperedToken, SECRET);

    expect(result.valid).toBe(false);
    expect(result.payload).toBeUndefined();
    expect(result.error).toBeDefined();
  });

  it('menolak token jika tanda tangan dimodifikasi (tampered signature)', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    const [encodedPayload, signature] = token.split('.');

    // Ubah 1 karakter pada signature
    const tamperedSignature =
      signature[0] === 'A' ? 'B' + signature.slice(1) : 'A' + signature.slice(1);
    const tamperedToken = `${encodedPayload}.${tamperedSignature}`;
    const result = verifyTicketPayload(tamperedToken, SECRET);

    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/tanda tangan/i);
  });

  it('menolak token jika diverifikasi menggunakan secret yang berbeda', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    const result = verifyTicketPayload(token, 'wrong-secret-key');

    expect(result.valid).toBe(false);
    expect(result.error).toMatch(/tanda tangan/i);
  });

  it('menolak token dengan panjang signature berbeda tanpa melempar RangeError', () => {
    const token = signTicketPayload(VALID_PAYLOAD, SECRET);
    const [encodedPayload] = token.split('.');

    // Signature terlalu pendek atau terlalu panjang
    const shortToken = `${encodedPayload}.short`;
    const longToken = `${encodedPayload}.${'A'.repeat(80)}`;

    expect(() => verifyTicketPayload(shortToken, SECRET)).not.toThrow();
    expect(verifyTicketPayload(shortToken, SECRET).valid).toBe(false);

    expect(() => verifyTicketPayload(longToken, SECRET)).not.toThrow();
    expect(verifyTicketPayload(longToken, SECRET).valid).toBe(false);
  });

  it('menolak format token yang tidak valid atau cacat', () => {
    expect(verifyTicketPayload('', SECRET).valid).toBe(false);
    expect(verifyTicketPayload('no-dot-token', SECRET).valid).toBe(false);
    expect(verifyTicketPayload('part1.part2.part3', SECRET).valid).toBe(false);
    expect(verifyTicketPayload('not-json.valid-length-signature-abcdefghijklmnopqrstu', SECRET).valid).toBe(false);
  });

  it('melempar error jika signTicketPayload dipanggil tanpa secret', () => {
    expect(() => signTicketPayload(VALID_PAYLOAD, '')).toThrow(/secret/i);
  });

  describe('getQrSecret', () => {
    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('mengembalikan QR_SECRET jika tersedia', () => {
      vi.stubEnv('QR_SECRET', 'prod-secret-abc');
      expect(getQrSecret()).toBe('prod-secret-abc');
    });

    it('melempar error di production jika QR_SECRET dan SUPABASE_SERVICE_ROLE_KEY kosong', () => {
      vi.stubEnv('NODE_ENV', 'production');
      vi.stubEnv('QR_SECRET', '');
      vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
      expect(() => getQrSecret()).toThrow(/QR_SECRET/i);
    });
  });
});
