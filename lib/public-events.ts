export interface PublicTicketTier {
  available_quota?: number | null;
}

export interface PublicEvent {
  id: string;
  date?: string | null;
  ticket_tiers?: PublicTicketTier[] | null;
}

const EVENT_ACTIVE_GRACE_MS = 86_400_000;

export function getReferenceTimestamp(): number {
  return Date.now();
}

export function isPublicEventUpcoming(event: PublicEvent, referenceTime: number): boolean {
  if (!event.date) return true;
  const timestamp = new Date(event.date).getTime();
  if (Number.isNaN(timestamp)) return true;
  return timestamp > referenceTime - EVENT_ACTIVE_GRACE_MS;
}

/**
 * Menentukan apakah pementasan sudah selesai (tanggal valid telah melewati batas tampil aktif).
 */
export function isPublicEventCompleted(
  event: Pick<PublicEvent, 'date'>,
  referenceTime: number,
): boolean {
  if (!event.date) return false;
  const timestamp = new Date(event.date).getTime();
  if (Number.isNaN(timestamp)) return false;
  return timestamp <= referenceTime - EVENT_ACTIVE_GRACE_MS;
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

    const firstDate = new Date(first.date || 0).getTime();
    const secondDate = new Date(second.date || 0).getTime();
    return isPublicEventUpcoming(first, referenceTime)
      ? firstDate - secondDate
      : secondDate - firstDate;
  });
}
