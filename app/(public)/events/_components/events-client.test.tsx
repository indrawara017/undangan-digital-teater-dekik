import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { EventsClient } from './events-client';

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

describe('EventsClient', () => {
  it('hanya menampilkan pementasan yang akan dimulai beserta detail lengkap tanpa arsip', () => {
    const referenceTime = new Date('2026-11-30T10:00:00Z').getTime();

    render(
      <EventsClient
        events={[
          {
            id: 'evt-1',
            title: 'Panen Anak',
            creator: 'Manik Sukadana',
            status: 'upcoming',
            date: '2026-12-20T19:30:00+07:00',
            location: 'Aula Teater',
            description: 'Kisah dramatis tentang harapan keluarga di desa pesisir.',
          },
          {
            id: 'evt-old',
            title: 'Lakon Lampau',
            creator: 'Teater Dekik',
            status: 'completed',
            date: '2024-05-10T19:30:00+07:00',
            location: 'Gedung Lama',
            description: 'Arsip pertunjukan terdahulu.',
          },
        ]}
        referenceTime={referenceTime}
      />
    );

    const posterLink = screen.getByRole('link', { name: 'Poster Panen Anak' });
    expect(posterLink).toHaveClass('aspect-[9/16]');
    expect(screen.getByText('Manik Sukadana')).toBeInTheDocument();
    expect(screen.getByText('Aula Teater')).toBeInTheDocument();
    expect(
      screen.getByText('Kisah dramatis tentang harapan keluarga di desa pesisir.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /detail lengkap/i })).toHaveAttribute(
      'href',
      '/events/panen-anak'
    );

    expect(screen.queryByText('Lakon Lampau')).not.toBeInTheDocument();
    expect(screen.queryByText(/arsip repertoar lampau/i)).not.toBeInTheDocument();
  });
});
