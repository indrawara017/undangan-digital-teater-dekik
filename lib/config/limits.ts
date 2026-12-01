/**
 * Pusat konstanta batas aplikasi (rate limit, unggahan, kompresi, paginasi, polling).
 */

export const RATE_LIMITS = {
  orders: {
    namespace: 'orders',
    maxRequests: 20,
    windowMs: 60_000,
    message: 'Terlalu banyak permintaan pemesanan. Mohon tunggu sebentar.',
  },
  uploadProof: {
    namespace: 'upload-proof',
    maxRequests: 12,
    windowMs: 60_000,
    message: 'Terlalu banyak percobaan unggah. Mohon tunggu sejenak.',
  },
  rsvp: {
    namespace: 'rsvp',
    maxRequests: 30,
    windowMs: 60_000,
    message: 'Terlalu banyak permintaan konfirmasi. Mohon tunggu sebentar.',
  },
  checkin: {
    namespace: 'checkin',
    maxRequests: 120,
    windowMs: 60_000,
    message: 'Terlalu banyak permintaan pemindaian. Mohon tunggu sejenak.',
  },
} as const;

export const UPLOAD_LIMITS = {
  proofMaxBytes: 5 * 1024 * 1024, // 5 MB
  imageMaxBytes: 15 * 1024 * 1024, // 15 MB
  audioMaxBytes: 8 * 1024 * 1024, // 8 MB
  allowedProofExtensions: ['jpg', 'png', 'webp'] as const,
  allowedProofMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  allowedImageMimeTypes: ['image/jpeg', 'image/png', 'image/webp'] as const,
  posterMaxDimension: 1600,
  proofMaxDimension: 1600,
  productMaxDimension: 1080,
  memberMaxDimension: 1080,
} as const;

export const PAGINATION_LIMITS = {
  adminPageSize: 25,
} as const;

export const POLLING_LIMITS = {
  orderStatusIntervalMs: 20_000,
} as const;
