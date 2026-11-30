import { describe, expect, it } from 'vitest';
import {
  attachDefaultEventTime,
  extractEventDateOnly,
  formatEventAdminDateTime,
  formatEventDateId,
  formatEventDateRangeId,
  formatEventTimeWib,
  hasExplicitEventTime,
  isPublicEventCompleted,
  orderPublicEvents,
} from './public-events';

const referenceTime = new Date('2026-09-19T00:00:00.000Z').getTime();

describe('orderPublicEvents, lifecycle status & date formatters', () => {
  it('prioritizes upcoming events with available tickets, then other upcoming events, then completed events', () => {
    const events = [
      { id: 'past', date: '2026-09-01T19:00:00.000Z', ticket_tiers: [{ available_quota: 10 }] },
      { id: 'explicit-done', status: 'completed' as const, date: '2026-10-25T19:00:00', ticket_tiers: [{ available_quota: 10 }] },
      { id: 'coming-soon', date: '2026-10-10T19:00:00.000Z', ticket_tiers: [] },
      { id: 'ready', date: '2026-10-20T19:00:00.000Z', ticket_tiers: [{ available_quota: 10 }] },
    ];

    expect(orderPublicEvents(events, referenceTime).map((event) => event.id)).toEqual([
      'ready',
      'coming-soon',
      'explicit-done',
      'past',
    ]);
  });

  it('honors explicit completed status and end_date alongside 24h past-date grace window', () => {
    expect(isPublicEventCompleted({ status: 'completed', date: '2028-01-01' }, referenceTime)).toBe(true);
    expect(isPublicEventCompleted({ status: 'completed', date: null }, referenceTime)).toBe(true);
    expect(
      isPublicEventCompleted(
        { status: 'upcoming', date: '2026-09-10T19:00:00.000Z', end_date: '2026-09-25T22:00:00.000Z' },
        referenceTime,
      ),
    ).toBe(false);
    expect(isPublicEventCompleted({ date: '2026-09-01T19:00:00.000Z' }, referenceTime)).toBe(true);
    expect(isPublicEventCompleted({ date: '2026-09-18T19:00:00.000Z' }, referenceTime)).toBe(false);
    expect(isPublicEventCompleted({ date: '2026-10-10T19:00:00.000Z' }, referenceTime)).toBe(false);
    expect(isPublicEventCompleted({ date: null }, referenceTime)).toBe(false);
    expect(isPublicEventCompleted({ date: 'invalid-date' }, referenceTime)).toBe(false);
  });

  it('parses and formats date-only YYYY-MM-DD without shifting day or fabricating start time', () => {
    expect(hasExplicitEventTime('2024-08-17')).toBe(false);
    expect(hasExplicitEventTime('2026-12-20T19:30:00')).toBe(true);
    expect(extractEventDateOnly('2026-12-20T19:30:00')).toBe('2026-12-20');
    expect(attachDefaultEventTime('2026-12-20', '19:30:00')).toBe('2026-12-20T19:30:00');

    expect(formatEventDateId('2024-08-17')).toBe('17 Agustus 2024');
    expect(formatEventTimeWib('2024-08-17')).toBe('');
    expect(formatEventTimeWib('2026-12-20T19:30:00')).toBe('19:30 WIB');
    expect(formatEventAdminDateTime('2024-08-17', 'completed')).toBe('Sabtu, 17 Agustus 2024');
    expect(formatEventAdminDateTime('2026-12-20T19:30:00', 'completed')).toBe('Minggu, 20 Desember 2026');
    expect(formatEventAdminDateTime('2026-12-20T19:30:00', 'upcoming')).toBe(
      'Minggu, 20 Desember 2026, 19:30 WIB',
    );
    expect(formatEventDateRangeId('2026-12-20T19:00:00', '2026-12-22T22:00:00')).toBe(
      '20–22 Desember 2026',
    );
  });
});
