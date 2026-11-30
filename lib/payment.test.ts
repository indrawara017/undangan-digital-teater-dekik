import { describe, it, expect } from 'vitest';
import {
  DEFAULT_ORDER_EXPIRY_HOURS,
  buildOrderPaymentWhatsAppUrl,
  formatWhatsAppDigits,
  getAvailablePaymentMethods,
  getPaymentMethodLabel,
  resolveConfiguredPaymentAccounts,
  resolveOrderExpiryHours,
  sanitizePaymentMethod,
} from './payment';

describe('payment helpers', () => {
  it('memetakan label metode pembayaran dengan aman', () => {
    expect(getPaymentMethodLabel('qris')).toBe('QRIS');
    expect(getPaymentMethodLabel('manual_transfer')).toBe('Transfer Bank');
    expect(getPaymentMethodLabel('ewallet')).toBe('E-Wallet');
    expect(getPaymentMethodLabel('free_ticket')).toBe('Tiket Gratis');
    expect(getPaymentMethodLabel(null)).toBe('Transfer Bank');
    expect(getPaymentMethodLabel(undefined)).toBe('Transfer Bank');
  });

  it('menormalkan input metode pembayaran ke nilai yang valid', () => {
    expect(sanitizePaymentMethod('qris')).toBe('qris');
    expect(sanitizePaymentMethod('ewallet')).toBe('ewallet');
    expect(sanitizePaymentMethod('manual_transfer')).toBe('manual_transfer');
    expect(sanitizePaymentMethod('free_ticket')).toBe('manual_transfer');
    expect(sanitizePaymentMethod('invalid')).toBe('manual_transfer');
  });

  it('menggabungkan rekening utama dengan akun tambahan tanpa duplikasi', () => {
    const accounts = resolveConfiguredPaymentAccounts({
      bankName: 'Bank BRI',
      bankAccountNumber: '1234 5678',
      bankAccountHolder: 'Teater Dekik',
      paymentAccounts: [
        {
          id: 'acc-1',
          type: 'bank',
          label: 'Bank BRI',
          accountNumber: '12345678',
          accountHolder: 'Teater Dekik',
        },
        {
          id: 'acc-2',
          type: 'ewallet',
          label: 'GoPay',
          accountNumber: '08123456789',
          accountHolder: 'Teater Dekik',
        },
      ],
    });

    expect(accounts).toHaveLength(2);
    expect(accounts[0].label).toBe('Bank BRI');
    expect(accounts[1]).toMatchObject({ type: 'ewallet', label: 'GoPay' });
  });

  it('menampilkan opsi checkout sesuai konfigurasi QRIS, bank, dan e-wallet', () => {
    const methods = getAvailablePaymentMethods({
      qrisImageUrl: 'https://example.com/qris.png',
      qrisLabel: 'QRIS Dekik',
      bankName: 'Bank BRI',
      bankAccountNumber: '1234',
      bankAccountHolder: 'Teater Dekik',
      paymentAccounts: [
        {
          id: 'ew-1',
          type: 'ewallet',
          label: 'DANA',
          accountNumber: '0812000',
          accountHolder: 'Teater Dekik',
        },
      ],
    });

    expect(methods.map((m) => m.id)).toEqual(['qris', 'manual_transfer', 'ewallet']);
    expect(methods[0].description).toContain('QRIS Dekik');
  });

  it('mengambil batas waktu order valid dan fallback ke default', () => {
    expect(resolveOrderExpiryHours(undefined)).toBe(DEFAULT_ORDER_EXPIRY_HOURS);
    expect(resolveOrderExpiryHours({ orderExpiryHours: 12 })).toBe(12);
    expect(resolveOrderExpiryHours({ orderExpiryHours: 0 })).toBe(DEFAULT_ORDER_EXPIRY_HOURS);
    expect(resolveOrderExpiryHours({ orderExpiryHours: 999 })).toBe(DEFAULT_ORDER_EXPIRY_HOURS);
  });

  it('membuat tautan WhatsApp konfirmasi terformat dengan benar', () => {
    expect(formatWhatsAppDigits('0812-3456-7890')).toBe('6281234567890');
    expect(formatWhatsAppDigits('')).toBe('');

    const url = buildOrderPaymentWhatsAppUrl({
      orderNumber: 'ORD-2611-AABBCC',
      eventTitle: 'Panen Anak',
      buyerName: 'Sinta',
      totalAmount: 75000,
      paymentMethod: 'qris',
      whatsapp: '081234567890',
    });

    expect(url).toContain('https://wa.me/6281234567890?text=');
    const decoded = decodeURIComponent(url!.split('text=')[1]);
    expect(decoded).toContain('ORD-2611-AABBCC');
    expect(decoded).toContain('Panen Anak');
    expect(decoded).toContain('QRIS');
    expect(decoded).toContain('75.000');
  });
});
