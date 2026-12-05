import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { EventsStudioPanel } from './events-studio-panel';

vi.mock('./design-main-assets', () => ({
  DesignMainAssets: ({ selectedEventId }: { selectedEventId: string }) => (
    <div data-testid="design-main-assets">{selectedEventId}</div>
  ),
}));
vi.mock('./design-audio-assets', () => ({
  DesignAudioAssets: () => <div data-testid="design-audio-assets" />,
}));
vi.mock('./design-cast-assigner', () => ({
  DesignCastAssigner: ({ eventId }: { eventId: string }) => (
    <div data-testid="design-cast-assigner">{eventId}</div>
  ),
}));
vi.mock('./design-logos', () => ({
  DesignLogos: ({ eventId }: { eventId: string }) => (
    <div data-testid="design-logos">{eventId}</div>
  ),
}));
vi.mock('./design-sponsors', () => ({
  DesignSponsors: ({ eventId }: { eventId: string }) => (
    <div data-testid="design-sponsors">{eventId}</div>
  ),
}));
vi.mock('./design-gallery', () => ({
  DesignGallery: ({ eventId }: { eventId: string }) => (
    <div data-testid="design-gallery">{eventId}</div>
  ),
}));

describe('EventsStudioPanel', () => {
  it('menampilkan seluruh bagian aset dan tim secara langsung tanpa tab serta tombol aksi utama', () => {
    const onBack = vi.fn();
    const onEditEvent = vi.fn();

    render(
      <EventsStudioPanel
        event={{
          id: 'ev-1',
          title: 'Sandyakala',
          status: 'upcoming',
          date: '2026-12-20T19:30:00+07:00',
          location: 'Gedung Kesenian',
        }}
        onBack={onBack}
        onEditEvent={onEditEvent}
        onRefresh={vi.fn()}
      />,
    );

    expect(screen.getByText('Sandyakala')).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();

    expect(screen.getByTestId('design-main-assets')).toHaveTextContent('ev-1');
    expect(screen.getByTestId('design-audio-assets')).toBeInTheDocument();
    expect(screen.getByTestId('design-cast-assigner')).toHaveTextContent('ev-1');
    expect(screen.getByTestId('design-logos')).toHaveTextContent('ev-1');
    expect(screen.getByTestId('design-sponsors')).toHaveTextContent('ev-1');
    expect(screen.getByTestId('design-gallery')).toHaveTextContent('ev-1');

    expect(screen.getByRole('heading', { name: /aset visual utama/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /audio & soundtrack/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /pemeran & tim produksi/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /logo kolaborasi & sponsor/i })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /galeri dokumentasi/i })).toBeInTheDocument();

    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null);
    fireEvent.click(screen.getByRole('button', { name: /preview undangan/i }));
    expect(openSpy).toHaveBeenCalledWith(
      '/undangan/preview?event=ev-1',
      '_blank',
      'noopener,noreferrer',
    );
    openSpy.mockRestore();
  });
});
