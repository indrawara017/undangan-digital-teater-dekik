import { describe, expect, it, vi, beforeEach } from 'vitest';
import { syncGlobalHistoryWithEvents } from './timeline-sync';

const { downloadMock, uploadMock, selectOrderMock } = vi.hoisted(() => ({
  downloadMock: vi.fn(),
  uploadMock: vi.fn(),
  selectOrderMock: vi.fn(),
}));

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: selectOrderMock,
      }),
    }),
    storage: {
      from: () => ({
        download: downloadMock,
        upload: uploadMock,
      }),
    },
  },
}));

describe('syncGlobalHistoryWithEvents', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    uploadMock.mockResolvedValue({ error: null });
  });

  it('otomatis menggabungkan pementasan baru (terjadwal maupun selesai) bersama momen manual ke global/history.json', async () => {
    downloadMock.mockResolvedValue({
      data: {
        text: async () =>
          JSON.stringify([
            {
              id: 'founding-1',
              year: '18 Juli 2010',
              title: 'Awal Mula & Titik Temu',
              desc: 'Berdirinya komunitas.',
              tag: 'Kelahiran Komunitas',
            },
          ]),
      },
      error: null,
    });

    selectOrderMock.mockResolvedValue({
      data: [
        {
          id: 'ev-1',
          title: 'Panen Anak',
          slug: 'panen-anak',
          creator: 'Manik Sukadana',
          status: 'upcoming',
          date: '2027-08-03T19:30:00',
          end_date: null,
          description: 'Lakon terbaru.',
        },
        {
          id: 'ev-2',
          title: 'Sandyakala',
          slug: 'sandyakala',
          creator: 'Teater Dekik',
          status: 'completed',
          date: '2025-11-10',
          end_date: null,
          description: 'Arsip pementasan.',
        },
      ],
      error: null,
    });

    const referenceTime = new Date('2026-11-30T12:00:00.000Z').getTime();
    const result = await syncGlobalHistoryWithEvents(undefined, referenceTime);

    expect(result.map((item) => item.title)).toEqual([
      'Awal Mula & Titik Temu',
      'Sandyakala',
      'Panen Anak',
    ]);
    expect(uploadMock).toHaveBeenCalledTimes(1);
    expect(uploadMock).toHaveBeenCalledWith(
      'global/history.json',
      expect.any(Blob),
      expect.objectContaining({ upsert: true })
    );
  });
});
