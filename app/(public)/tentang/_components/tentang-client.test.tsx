import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { DEFAULT_TIMELINE } from '@/lib/config';
import { TentangClient } from './tentang-client';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: { href: string; children?: ReactNode } & ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe('TentangClient Jejak Langkah Panggung', () => {
  it('menampilkan seluruh item linimasa secara lengkap dengan anchor #linimasa dan tautan detail pementasan', () => {
    const timelineItems = [
      { id: 't1', year: '18 Juli 2010', title: 'Awal Mula', desc: 'Berdirinya komunitas.', tag: 'Kelahiran' },
      { id: 't2', year: '2021', title: 'Pentas Pertama', desc: 'Lakon debut.', tag: 'Pementasan' },
      { id: 't3', year: '2023', title: 'Kolaborasi', desc: 'Kolaborasi lintas seni.', tag: 'Kolaborasi' },
      { id: 't4', year: '2025', title: 'Panggung Terbuka', desc: 'Pentas publik.', tag: 'Eksplorasi' },
      { id: 't5', year: '2026', title: 'Sandyakala', desc: 'Lakon selesai.', tag: 'Karya: Teater Dekik', eventId: 'ev-done' },
      { id: 't6', year: '2026', title: 'Momen Keenam', desc: 'Lanjutan catatan sejarah.', tag: 'Arsip' },
      { id: 't7', year: '2026', title: 'Momen Ketujuh', desc: 'Catatan ketujuh lengkap.', tag: 'Arsip' },
    ];

    const { container } = render(
      <TentangClient
        members={[]}
        timelineEvents={timelineItems}
        events={[
          {
            id: 'ev-done',
            title: 'Sandyakala',
            slug: 'sandyakala',
            date: '2026-04-12T19:00:00.000Z',
          },
        ]}
        referenceTime={new Date('2026-11-28T12:00:00.000Z').getTime()}
      />
    );

    const timelineSection = container.querySelector('#linimasa') as HTMLElement | null;
    expect(timelineSection).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /jejak langkah panggung/i })).toBeInTheDocument();

    expect(
      screen.getAllByText(/bersatu, bersama dan terus berkarya/i).length
    ).toBeGreaterThanOrEqual(2);
    expect(screen.getByRole('region', { name: /visi dan misi/i })).toBeInTheDocument();
    expect(screen.getByText(/mengembangkan potensi/i)).toBeInTheDocument();
    expect(screen.getByRole('region', { name: /bidang pembelajaran dan kegiatan utama/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /keaktoran & olah tubuh/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /pementasan berbasis riset/i })).toBeInTheDocument();

    const scoped = within(timelineSection!);
    const headings = scoped.getAllByRole('heading', { level: 3 });
    expect(headings).toHaveLength(timelineItems.length);
    for (const item of timelineItems) {
      expect(scoped.getByRole('heading', { level: 3, name: item.title })).toBeInTheDocument();
    }
    // Terbaru ke terlama: tahun 2026 muncul sebelum tahun 2010
    expect(headings[0]).toHaveTextContent('Sandyakala');
    expect(headings[headings.length - 1]).toHaveTextContent('Awal Mula');

    const detailLink = scoped.getByRole('link', { name: /detail pementasan/i });
    expect(detailLink).toHaveAttribute('href', '/events/sandyakala');

    const posterImg = scoped.getByAltText('Poster Sandyakala');
    expect(posterImg).toBeInTheDocument();
    expect(decodeURIComponent(posterImg.getAttribute('src') || '')).toContain('/assets/ev-done/design.jpg');
  });

  it('menggunakan DEFAULT_TIMELINE terpusat saat timelineEvents kosong', () => {
    const { container } = render(<TentangClient members={[]} timelineEvents={[]} />);
    const timelineSection = container.querySelector('#linimasa') as HTMLElement;
    const scoped = within(timelineSection);

    for (const item of DEFAULT_TIMELINE) {
      expect(scoped.getByRole('heading', { level: 3, name: item.title })).toBeInTheDocument();
    }
  });
});
