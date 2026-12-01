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
  it('merender studio aset terintegrasi untuk pementasan terpilih dengan tombol kembali dan tab aset', () => {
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
    expect(screen.getByTestId('design-main-assets')).toHaveTextContent('ev-1');
    expect(screen.getByRole('tab', { name: /aset visual/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /audio/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /pemeran & tim/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /logo & sponsor/i })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /galeri/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /kembali/i }));
    expect(onBack).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /edit info/i }));
    expect(onEditEvent).toHaveBeenCalledTimes(1);
  });
});
