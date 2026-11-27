import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { HomeClient } from './home-client';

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

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  vi.useRealTimers();
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: originalMatchMedia,
  });
  vi.restoreAllMocks();
});

describe('HomeClient hero ambient video', () => {
  it('merender video hero bisu /videos/hero-stage.mp4 dan fallback bersih jika video gagal dimuat', () => {
    const { container } = render(
      <HomeClient
        events={[]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={Date.UTC(2026, 10, 28)}
      />
    );

    const heroFoldContainer = container.querySelector('.min-h-\\[100dvh\\]');
    expect(heroFoldContainer).toBeInTheDocument();
    expect(heroFoldContainer).toHaveClass('w-full', 'flex', 'flex-col');

    const marqueeSection = container.querySelector('section[aria-label="Sorotan Musim"]');
    expect(marqueeSection?.parentElement).toBe(heroFoldContainer);

    const heroSection = container.querySelector('section');
    expect(heroSection).toHaveClass('flex-1', 'w-full', 'overflow-hidden');

    const video = container.querySelector('video') as HTMLVideoElement | null;
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute('aria-hidden', 'true');
    expect(video).toHaveProperty('muted', true);
    expect(video).toHaveProperty('loop', true);
    expect(video).toHaveProperty('playsInline', true);
    expect(video).toHaveProperty('autoplay', true);
    expect(video).toHaveClass('h-full', 'w-full', 'object-cover', 'object-center', 'transform-gpu');

    const webmSource = video?.querySelector('source[type="video/webm"]');
    const mp4Source = video?.querySelector('source[type="video/mp4"]');
    expect(webmSource).toHaveAttribute('src', '/videos/hero-stage.webm?v=2');
    expect(mp4Source).toHaveAttribute('src', '/videos/hero-stage.mp4?v=2');

    fireEvent(mp4Source as Element, new Event('error'));
    expect(container.querySelector('video')).not.toBeInTheDocument();
  });

  it('menonaktifkan video hero saat prefers-reduced-motion aktif', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: query === '(prefers-reduced-motion: reduce)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const { container } = render(
      <HomeClient
        events={[]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={Date.UTC(2026, 10, 28)}
      />
    );

    expect(container.querySelector('video')).not.toBeInTheDocument();
  });

  it('menganimasikan judul hero Teater Dekik dengan efek typing perkata ke Aksara Jawa (putih) dan Latin (biru)', () => {
    vi.useFakeTimers();

    const stepTicks = (count: number) => {
      for (let i = 0; i < count; i += 1) {
        act(() => {
          vi.runOnlyPendingTimers();
        });
      }
    };

    render(
      <HomeClient
        events={[]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={Date.UTC(2026, 10, 28)}
      />
    );

    const heading = screen.getByRole('heading', { level: 1, name: /teater dekik/i });
    expect(heading).toHaveTextContent(/Teater\s*Dekik/);
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(2);

    // Tick 1: Hold 2200ms selesai -> menghapus huruf pertama ("Teater" -> "Teate")
    stepTicks(1);
    expect(heading).toHaveTextContent(/Teate\s*Dekik/);

    // Tick 2..6 (5 ticks): hapus sampai kosong, Tick 7: ketik glif pertama "꧋"
    stepTicks(6);
    const firstJavaneseTyping = heading.querySelectorAll('[lang="jv"]');
    expect(firstJavaneseTyping).toHaveLength(1);
    expect(firstJavaneseTyping[0]).toHaveTextContent('꧋');
    expect(firstJavaneseTyping[0]).toHaveClass('font-javanese', 'text-stage-noir-ink');
    expect(heading).toHaveTextContent('Dekik');
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(1);

    // 3 suku kata berikutnya -> penuh "꧋ꦠꦼꦲꦠꦼꦂ" + masih "Dekik" (biru)
    stepTicks(3);
    expect(heading).toHaveTextContent('꧋ꦠꦼꦲꦠꦼꦂ');
    expect(heading).toHaveTextContent('Dekik');

    // Kata kedua ("Dekik" -> "ꦢꦼꦏꦶꦏ꧀"): jeda(1) + hapus 4 huruf(4) + ketik 3 suku kata(3) = 8 ticks
    stepTicks(8);
    expect(heading).toHaveTextContent('꧋ꦠꦼꦲꦠꦼꦂ');
    expect(heading).toHaveTextContent('ꦢꦼꦏꦶꦏ꧀');
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(2);
    expect(heading.querySelectorAll('.text-stage-noir-ink')).toHaveLength(2);
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(0);

    // Hold 2400ms lalu kata pertama kembali menjadi "Teater" (biru): hapus 4 suku kata(4) + ketik 6 huruf(6) = 10 ticks
    stepTicks(10);
    expect(heading).toHaveTextContent('Teater');
    expect(heading).toHaveTextContent('ꦢꦼꦏꦶꦏ꧀');
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(1);
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(1);

    // Kata kedua kembali menjadi "Dekik" (biru): jeda(1) + hapus 2 suku kata(2) + ketik 5 huruf(5) -> wait exact: 3->2(1), 2->1(1), 1->0(1), type 5(5) = 8 ticks
    stepTicks(8);
    expect(heading).toHaveTextContent(/Teater\s*Dekik/);
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(2);
  });
});
