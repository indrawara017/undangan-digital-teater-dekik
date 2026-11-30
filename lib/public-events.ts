import type { EventLifecycleStatus } from '@/lib/types';

export interface PublicTicketTier {
  available_quota?: number | null;
}

export interface PublicEvent {
  id: string;
  date?: string | null;
  end_date?: string | null;
  status?: EventLifecycleStatus | null;
  ticket_tiers?: PublicTicketTier[] | null;
}

const EVENT_ACTIVE_GRACE_MS = 86_400_000;
const DATE_ONLY_REGEX = /^(\d{4})-(\d{2})-(\d{2})$/;
const EXPLICIT_TIME_REGEX = /(?:T|\s)\d{2}:\d{2}/;

const INDONESIAN_DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'] as const;
const INDONESIAN_SHORT_DAYS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'] as const;
const INDONESIAN_MONTHS = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;
const INDONESIAN_SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export function getReferenceTimestamp(): number {
  return Date.now();
}

export function hasExplicitEventTime(dateStr?: string | null): boolean {
  if (!dateStr) return false;
  return EXPLICIT_TIME_REGEX.test(dateStr.trim());
}

/**
 * Mem-parse tanggal pementasan secara deterministik:
 * - Format YYYY-MM-DD (tanpa jam) diparse sebagai tanggal kalender lokal (12:00)
 *   agar tidak bergeser hari oleh perbedaan timezone UTC.
 * - Format datetime diparse sebagai Date standar.
 */
export function parseEventDate(dateStr?: string | null): Date | null {
  if (!dateStr) return null;
  const trimmed = dateStr.trim();
  if (!trimmed) return null;

  const dateOnlyMatch = trimmed.match(DATE_ONLY_REGEX);
  if (dateOnlyMatch) {
    const year = Number(dateOnlyMatch[1]);
    const month = Number(dateOnlyMatch[2]);
    const day = Number(dateOnlyMatch[3]);
    const localDate = new Date(year, month - 1, day, 12, 0, 0);
    if (
      Number.isNaN(localDate.getTime()) ||
      localDate.getFullYear() !== year ||
      localDate.getMonth() !== month - 1 ||
      localDate.getDate() !== day
    ) {
      return null;
    }
    return localDate;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function extractEventDateOnly(dateStr?: string | null): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  if (!trimmed) return '';
  if (DATE_ONLY_REGEX.test(trimmed)) return trimmed;

  const parsed = parseEventDate(trimmed);
  if (!parsed) return '';
  const year = parsed.getFullYear();
  const month = String(parsed.getMonth() + 1).padStart(2, '0');
  const day = String(parsed.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function attachDefaultEventTime(
  dateStr?: string | null,
  defaultTime = '19:30:00',
): string {
  const trimmed = dateStr?.trim() || '';
  if (!trimmed) return '';
  if (hasExplicitEventTime(trimmed)) return trimmed;

  const dateOnly = extractEventDateOnly(trimmed);
  if (!dateOnly) return trimmed;
  return `${dateOnly}T${defaultTime}`;
}

export function getEventYear(dateStr?: string | null, fallbackYear?: number): string {
  const parsed = parseEventDate(dateStr);
  if (parsed) return parsed.getFullYear().toString();
  if (typeof fallbackYear === 'number' && Number.isFinite(fallbackYear)) {
    return fallbackYear.toString();
  }
  return new Date().getFullYear().toString();
}

export function formatEventDateId(dateStr?: string | null, emptyLabel = 'Segera'): string {
  if (!dateStr?.trim()) return emptyLabel;
  const parsed = parseEventDate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.getDate()} ${INDONESIAN_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function formatEventCompactDateId(dateStr?: string | null, emptyLabel = 'Segera'): string {
  if (!dateStr?.trim()) return emptyLabel;
  const parsed = parseEventDate(dateStr);
  if (!parsed) return dateStr;
  return `${parsed.getDate()} ${INDONESIAN_SHORT_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function formatEventShortDateId(dateStr?: string | null, emptyLabel = 'Segera'): string {
  if (!dateStr?.trim()) return emptyLabel;
  const parsed = parseEventDate(dateStr);
  if (!parsed) return dateStr;
  return `${INDONESIAN_SHORT_DAYS[parsed.getDay()]}, ${parsed.getDate()}/${parsed.getMonth() + 1}`;
}

export function formatEventMonthYearId(dateStr?: string | null): string {
  if (!dateStr?.trim()) return '';
  const parsed = parseEventDate(dateStr);
  if (!parsed) return '';
  return `${INDONESIAN_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
}

export function formatEventTimeWib(dateStr?: string | null, withSuffix = true): string {
  if (!hasExplicitEventTime(dateStr)) return '';
  const parsed = parseEventDate(dateStr);
  if (!parsed) return '';
  const hh = String(parsed.getHours()).padStart(2, '0');
  const mm = String(parsed.getMinutes()).padStart(2, '0');
  return withSuffix ? `${hh}:${mm} WIB` : `${hh}:${mm}`;
}

export function formatEventAdminDateTime(
  dateStr?: string | null,
  status?: EventLifecycleStatus | null,
): string {
  if (!dateStr?.trim()) return '-';
  const parsed = parseEventDate(dateStr);
  if (!parsed) return dateStr;

  const baseDate = `${INDONESIAN_DAYS[parsed.getDay()]}, ${parsed.getDate()} ${INDONESIAN_MONTHS[parsed.getMonth()]} ${parsed.getFullYear()}`;
  if (status === 'completed') return baseDate;

  const time = formatEventTimeWib(dateStr, true);
  return time ? `${baseDate}, ${time}` : baseDate;
}

export function formatEventDateRangeId(
  dateStr?: string | null,
  endDateStr?: string | null,
  emptyLabel = 'Segera',
): string {
  const startLabel = formatEventDateId(dateStr, emptyLabel);
  if (!dateStr?.trim() || !endDateStr?.trim()) return startLabel;

  const startParsed = parseEventDate(dateStr);
  const endParsed = parseEventDate(endDateStr);
  if (!startParsed || !endParsed) return startLabel;

  const sameCalendarDay =
    startParsed.getFullYear() === endParsed.getFullYear() &&
    startParsed.getMonth() === endParsed.getMonth() &&
    startParsed.getDate() === endParsed.getDate();

  if (sameCalendarDay) return startLabel;

  if (
    startParsed.getFullYear() === endParsed.getFullYear() &&
    startParsed.getMonth() === endParsed.getMonth()
  ) {
    return `${startParsed.getDate()}–${endParsed.getDate()} ${INDONESIAN_MONTHS[endParsed.getMonth()]} ${endParsed.getFullYear()}`;
  }

  return `${startLabel} – ${formatEventDateId(endDateStr, emptyLabel)}`;
}

/**
 * Menentukan apakah pementasan sudah selesai:
 * - Bernilai true bila status eksplisit 'completed', atau
 * - Tanggal selesai/pelaksanaan valid telah melewati batas tampil aktif (24 jam).
 */
export function isPublicEventCompleted(
  event: Pick<PublicEvent, 'date' | 'end_date' | 'status'>,
  referenceTime: number,
): boolean {
  if (event.status === 'completed') return true;
  const effectiveEnd = event.end_date || event.date;
  if (!effectiveEnd) return false;
  const parsed = parseEventDate(effectiveEnd);
  if (!parsed) return false;
  return parsed.getTime() <= referenceTime - EVENT_ACTIVE_GRACE_MS;
}

export function isPublicEventUpcoming(event: PublicEvent, referenceTime: number): boolean {
  return !isPublicEventCompleted(event, referenceTime);
}

export function isPublicEventReadyToOrder(event: PublicEvent, referenceTime: number): boolean {
  return isPublicEventUpcoming(event, referenceTime) && Boolean(
    event.ticket_tiers?.some((tier) => (tier.available_quota || 0) > 0),
  );
}

export function orderPublicEvents<T extends PublicEvent>(events: T[], referenceTime: number): T[] {
  const getPriority = (event: T) => {
    if (isPublicEventReadyToOrder(event, referenceTime)) return 0;
    return isPublicEventUpcoming(event, referenceTime) ? 1 : 2;
  };

  return [...events].sort((first, second) => {
    const priorityDifference = getPriority(first) - getPriority(second);
    if (priorityDifference) return priorityDifference;

    const firstDate = parseEventDate(first.date)?.getTime() ?? 0;
    const secondDate = parseEventDate(second.date)?.getTime() ?? 0;
    return isPublicEventUpcoming(first, referenceTime)
      ? firstDate - secondDate
      : secondDate - firstDate;
  });
}
