import { z } from 'zod';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const uuidString = (message: string) =>
  z.string().trim().regex(UUID_REGEX, message);

export const rsvpPayloadSchema = z.object({
  invitationId: uuidString('Identitas undangan atau tamu tidak valid.'),
  guestId: uuidString('Identitas undangan atau tamu tidak valid.'),
  status: z.enum(['attending', 'declined'], {
    error: 'Status RSVP harus attending atau declined.',
  }),
});

export type RsvpPayloadInput = z.infer<typeof rsvpPayloadSchema>;

export const orderItemInputSchema = z.object({
  tierId: uuidString('Kategori tiket atau jumlah pemegang tiket tidak valid.'),
  attendees: z
    .array(
      z
        .string({ error: 'Semua nama pemegang tiket harus diisi (maks 120 karakter).' })
        .trim()
        .min(1, 'Semua nama pemegang tiket harus diisi (maks 120 karakter).')
        .max(120, 'Semua nama pemegang tiket harus diisi (maks 120 karakter).'),
    )
    .min(1, 'Kategori tiket atau jumlah pemegang tiket tidak valid.'),
});

export const orderCreateSchema = z.object({
  eventId: uuidString('ID pementasan tidak valid.'),
  buyerName: z
    .string({ error: 'Nama lengkap pembeli harus diisi (2–120 karakter).' })
    .trim()
    .min(2, 'Nama lengkap pembeli harus diisi (2–120 karakter).')
    .max(120, 'Nama lengkap pembeli harus diisi (2–120 karakter).'),
  buyerPhone: z
    .string({ error: 'Nomor WhatsApp pembeli tidak valid.' })
    .trim()
    .refine((val) => {
      const digits = val.replace(/[^0-9]/g, '');
      return digits.length >= 8 && digits.length <= 20;
    }, 'Nomor WhatsApp pembeli tidak valid.'),
  buyerEmail: z
    .string()
    .trim()
    .optional()
    .default('')
    .refine(
      (val) => !val || (EMAIL_REGEX.test(val) && val.length <= 120),
      'Format email pembeli tidak valid.',
    ),
  paymentMethod: z.unknown().optional(),
  items: z
    .array(orderItemInputSchema, { error: 'Pilih minimal 1 tiket untuk dipesan.' })
    .min(1, 'Pilih minimal 1 tiket untuk dipesan.'),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;

export const checkinPayloadSchema = z.object({
  scannedCode: z
    .string({ error: 'Kode tiket tidak boleh kosong.' })
    .trim()
    .min(1, 'Kode tiket tidak boleh kosong.'),
  selectedEventId: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length > 0 ? v : undefined)),
});

export type CheckinPayloadInput = z.infer<typeof checkinPayloadSchema>;
