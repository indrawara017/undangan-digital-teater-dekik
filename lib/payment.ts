export type SelectablePaymentMethodId = 'qris' | 'manual_transfer' | 'ewallet';
export type PaymentMethodId = SelectablePaymentMethodId | 'free_ticket';
export type PaymentAccountType = 'bank' | 'ewallet';

export interface PaymentAccountItem {
  id: string;
  type: PaymentAccountType;
  label: string;
  accountNumber: string;
  accountHolder: string;
}

export interface PaymentConfigLike {
  whatsapp?: string;
  bankName?: string;
  bankAccountNumber?: string;
  bankAccountHolder?: string;
  qrisImageUrl?: string;
  qrisLabel?: string;
  paymentAccounts?: PaymentAccountItem[];
  orderExpiryHours?: number;
}

export interface PaymentMethodOption {
  id: SelectablePaymentMethodId;
  label: string;
  description: string;
  badge?: string;
}

export const DEFAULT_ORDER_EXPIRY_HOURS = 6;
export const ORDER_EXPIRY_HOUR_OPTIONS = [2, 4, 6, 12, 24] as const;

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  qris: 'QRIS',
  manual_transfer: 'Transfer Bank',
  ewallet: 'E-Wallet',
  free_ticket: 'Tiket Gratis',
};

/**
 * Mengembalikan label metode pembayaran yang mudah dibaca manusia.
 */
export function getPaymentMethodLabel(method?: string | null): string {
  if (!method) return PAYMENT_METHOD_LABELS.manual_transfer;
  return PAYMENT_METHOD_LABELS[method] ?? method;
}

/**
 * Memvalidasi dan menormalkan ID metode pembayaran dari payload checkout/API.
 */
export function sanitizePaymentMethod(input: unknown): SelectablePaymentMethodId {
  if (input === 'qris' || input === 'manual_transfer' || input === 'ewallet') {
    return input;
  }
  return 'manual_transfer';
}

/**
 * Menormalkan daftar rekening bank dan akun e-wallet dengan fallback ke field bank utama lama.
 */
export function resolveConfiguredPaymentAccounts(
  config?: PaymentConfigLike | null
): PaymentAccountItem[] {
  const defaultHolder = config?.bankAccountHolder?.trim() || 'Teater Dekik';
  const rawAccounts = Array.isArray(config?.paymentAccounts) ? config.paymentAccounts : [];

  const normalized = rawAccounts
    .map((item, idx): PaymentAccountItem | null => {
      if (!item || typeof item !== 'object') return null;
      const label = typeof item.label === 'string' ? item.label.trim() : '';
      const accountNumber =
        typeof item.accountNumber === 'string' ? item.accountNumber.trim() : '';
      if (!label || !accountNumber) return null;

      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `acc-${idx + 1}`,
        type: item.type === 'ewallet' ? 'ewallet' : 'bank',
        label,
        accountNumber,
        accountHolder:
          typeof item.accountHolder === 'string' && item.accountHolder.trim()
            ? item.accountHolder.trim()
            : defaultHolder,
      };
    })
    .filter((item): item is PaymentAccountItem => item !== null);

  const hasExplicitPrimary =
    Boolean(config?.bankName?.trim()) && Boolean(config?.bankAccountNumber?.trim());

  const primaryAccount: PaymentAccountItem | null = hasExplicitPrimary
    ? {
        id: 'primary-bank',
        type: 'bank',
        label: config!.bankName!.trim(),
        accountNumber: config!.bankAccountNumber!.trim(),
        accountHolder: defaultHolder,
      }
    : null;

  if (normalized.length > 0) {
    if (!primaryAccount) return normalized;
    const primaryKey = `${primaryAccount.label.toLowerCase()}::${primaryAccount.accountNumber.replace(/\s+/g, '')}`;
    const alreadyIncludesPrimary = normalized.some(
      (item) =>
        item.id === 'primary-bank' ||
        `${item.label.toLowerCase()}::${item.accountNumber.replace(/\s+/g, '')}` === primaryKey
    );
    return alreadyIncludesPrimary ? normalized : [primaryAccount, ...normalized];
  }

  if (primaryAccount) {
    return [primaryAccount];
  }

  return [
    {
      id: 'primary-bank',
      type: 'bank',
      label: config?.bankName?.trim() || 'Bank BRI',
      accountNumber: config?.bankAccountNumber?.trim() || '1234 5678 9012 3456',
      accountHolder: defaultHolder,
    },
  ];
}

/**
 * Menghasilkan daftar metode pembayaran yang tersedia untuk ditampilkan pada halaman checkout.
 */
export function getAvailablePaymentMethods(
  config?: PaymentConfigLike | null
): PaymentMethodOption[] {
  const options: PaymentMethodOption[] = [];

  if (config?.qrisImageUrl?.trim()) {
    options.push({
      id: 'qris',
      label: 'QRIS',
      description: config.qrisLabel?.trim()
        ? `Scan ${config.qrisLabel.trim()} lewat semua m-banking & e-wallet`
        : 'Scan kode QR lewat semua m-banking & e-wallet',
      badge: 'Instan via Scan',
    });
  }

  const accounts = resolveConfiguredPaymentAccounts(config);
  const bankAccounts = accounts.filter((acc) => acc.type === 'bank');
  const ewalletAccounts = accounts.filter((acc) => acc.type === 'ewallet');

  if (bankAccounts.length > 0) {
    options.push({
      id: 'manual_transfer',
      label: 'Transfer Bank',
      description: bankAccounts.map((acc) => acc.label).join(' · '),
    });
  }

  if (ewalletAccounts.length > 0) {
    options.push({
      id: 'ewallet',
      label: 'E-Wallet',
      description: ewalletAccounts.map((acc) => acc.label).join(' · '),
    });
  }

  if (options.length === 0) {
    options.push({
      id: 'manual_transfer',
      label: 'Transfer Bank',
      description: config?.bankName?.trim() || 'Bank BRI',
    });
  }

  return options;
}

/**
 * Mengambil durasi kedaluwarsa pesanan dalam jam dari konfigurasi global.
 */
export function resolveOrderExpiryHours(
  config?: Pick<PaymentConfigLike, 'orderExpiryHours'> | null
): number {
  const numeric = Number(config?.orderExpiryHours);
  if (Number.isFinite(numeric) && numeric >= 1 && numeric <= 168) {
    return Math.round(numeric);
  }
  return DEFAULT_ORDER_EXPIRY_HOURS;
}

/**
 * Menormalkan nomor WhatsApp Indonesia menjadi format digit internasional (62...).
 */
export function formatWhatsAppDigits(raw?: string | null): string {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  return digits;
}

/**
 * Membuat URL WhatsApp Admin terisi otomatis untuk konfirmasi pembayaran pesanan.
 */
export function buildOrderPaymentWhatsAppUrl({
  orderNumber,
  eventTitle,
  buyerName,
  totalAmount,
  paymentMethod,
  whatsapp,
}: {
  orderNumber: string;
  eventTitle?: string | null;
  buyerName?: string | null;
  totalAmount: number;
  paymentMethod?: string | null;
  whatsapp?: string | null;
}): string | null {
  const digits = formatWhatsAppDigits(whatsapp);
  if (!digits) return null;

  const lines = [
    `Halo Admin Teater Dekik, saya ingin konfirmasi pembayaran tiket:`,
    `• No. Pesanan: ${orderNumber}`,
    ...(eventTitle ? [`• Acara: ${eventTitle}`] : []),
    ...(buyerName ? [`• Nama Pemesan: ${buyerName}`] : []),
    `• Metode: ${getPaymentMethodLabel(paymentMethod)}`,
    `• Total: Rp ${totalAmount.toLocaleString('id-ID')}`,
    `Terima kasih.`,
  ];

  return `https://wa.me/${digits}?text=${encodeURIComponent(lines.join('\n'))}`;
}
