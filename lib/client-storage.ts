export const LAST_ORDER_STORAGE_KEY = 'teater_dekik_last_order_number';
const CHECKOUT_DRAFT_PREFIX = 'teater_dekik_checkout_draft:';
const ORDER_NUMBER_PATTERN = /^[A-Z0-9-]{4,40}$/;

export interface CheckoutDraft {
  quantities: Record<string, number>;
  buyerName: string;
  buyerPhone: string;
  buyerEmail: string;
  attendeeNames: Record<string, string[]>;
  selectedPaymentMethod: string;
  sameAsBuyer: boolean;
}

/**
 * Menyimpan HANYA nomor pesanan terakhir di perangkat (tanpa data pribadi lain)
 * agar halaman /orders dapat menampilkan akses cepat satu ketukan.
 */
export function saveLastOrderNumber(orderNumber: string): void {
  if (typeof window === 'undefined') return;
  const normalized = orderNumber.trim().toUpperCase();
  if (!ORDER_NUMBER_PATTERN.test(normalized)) return;
  try {
    window.localStorage.setItem(LAST_ORDER_STORAGE_KEY, normalized);
  } catch {
    // Abaikan kegagalan storage pada mode privasi ketat
  }
}

export function getLastOrderNumber(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LAST_ORDER_STORAGE_KEY);
    if (!raw) return null;
    const normalized = raw.trim().toUpperCase();
    return ORDER_NUMBER_PATTERN.test(normalized) ? normalized : null;
  } catch {
    return null;
  }
}

export function clearLastOrderNumber(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LAST_ORDER_STORAGE_KEY);
  } catch {}
}

export function saveCheckoutDraft(eventId: string, draft: CheckoutDraft): void {
  if (typeof window === 'undefined' || !eventId) return;
  try {
    window.sessionStorage.setItem(
      `${CHECKOUT_DRAFT_PREFIX}${eventId}`,
      JSON.stringify(draft),
    );
  } catch {}
}

export function loadCheckoutDraft(eventId: string): Partial<CheckoutDraft> | null {
  if (typeof window === 'undefined' || !eventId) return null;
  try {
    const raw = window.sessionStorage.getItem(`${CHECKOUT_DRAFT_PREFIX}${eventId}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as Partial<CheckoutDraft>;
  } catch {
    return null;
  }
}

export function clearCheckoutDraft(eventId: string): void {
  if (typeof window === 'undefined' || !eventId) return;
  try {
    window.sessionStorage.removeItem(`${CHECKOUT_DRAFT_PREFIX}${eventId}`);
  } catch {}
}
