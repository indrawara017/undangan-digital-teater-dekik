import { beforeEach, describe, expect, it } from 'vitest';
import {
  LAST_ORDER_STORAGE_KEY,
  clearCheckoutDraft,
  clearLastOrderNumber,
  getLastOrderNumber,
  loadCheckoutDraft,
  saveCheckoutDraft,
  saveLastOrderNumber,
} from './client-storage';

describe('client-storage helpers (WP7)', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('menyimpan hanya nomor pesanan tervalidasi di localStorage tanpa data pribadi', () => {
    saveLastOrderNumber('ord-2612-ab12');
    expect(window.localStorage.getItem(LAST_ORDER_STORAGE_KEY)).toBe('ORD-2612-AB12');
    expect(getLastOrderNumber()).toBe('ORD-2612-AB12');

    // Abaikan format tidak valid
    saveLastOrderNumber('not valid with spaces!');
    expect(getLastOrderNumber()).toBe('ORD-2612-AB12');

    clearLastOrderNumber();
    expect(getLastOrderNumber()).toBeNull();
  });

  it('menyimpan, memuat, dan membersihkan draf checkout di sessionStorage per event', () => {
    saveCheckoutDraft('evt-1', {
      quantities: { 'tier-1': 2 },
      buyerName: 'Raka',
      buyerPhone: '081234567890',
      buyerEmail: 'raka@example.com',
      attendeeNames: { 'tier-1': ['Raka', 'Nadia'] },
      selectedPaymentMethod: 'qris',
      sameAsBuyer: true,
    });

    const loaded = loadCheckoutDraft('evt-1');
    expect(loaded?.buyerName).toBe('Raka');
    expect(loaded?.sameAsBuyer).toBe(true);
    expect(loadCheckoutDraft('evt-other')).toBeNull();

    clearCheckoutDraft('evt-1');
    expect(loadCheckoutDraft('evt-1')).toBeNull();
  });
});
