import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { EventsList } from './events-list';

describe('EventsList', () => {
  it('merender kolom Nama Pementasan, Tanggal Pementasan, Status Pementasan, dan Aksi dropdown tanpa badge', () => {
    render(
      <EventsList
        events={[
          {
            id: 'ev-2',
            title: 'Panen Anak',
            creator: 'Manik Sukadana',
            status: 'completed',
            date: '2024-08-17',
            location: 'Auditorium',
          },
          {
            id: 'ev-1',
            title: 'Sandyakala',
            creator: 'Teater Dekik',
            status: 'upcoming',
            date: '2026-12-20T19:30:00+07:00',
            location: 'Gedung Kesenian',
          },
        ]}
        onEditEvent={vi.fn()}
        onDeleteEvent={vi.fn()}
      />,
    );

    const table = screen.getByRole('table');
    const headers = within(table).getAllByRole('columnheader');
    expect(headers.map((h) => h.textContent?.trim())).toEqual([
      'Nama Pementasan',
      'Tanggal Pementasan',
      'Status Pementasan',
      'Aksi',
    ]);

    const rows = within(table).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('Sandyakala');
    expect(rows[2]).toHaveTextContent('Panen Anak');

    expect(document.querySelectorAll('[data-slot="badge"]')).toHaveLength(0);
    expect(screen.getAllByRole('button', { name: /menu aksi untuk sandyakala/i }).length).toBeGreaterThanOrEqual(1);
    expect(within(table).getByText('Akan Dimulai')).toBeInTheDocument();
    expect(within(table).getByText('Sudah Selesai')).toBeInTheDocument();
  });
});
