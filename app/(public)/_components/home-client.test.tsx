import { describe, expect, it, vi, afterEach } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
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
  window.localStorage?.clear?.();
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

  it('menganimasikan judul hero Teater Dekik dengan efek typing langsung mengganti seluruh teks ke Aksara Jawa (putih) dan kembali ke Latin (biru)', () => {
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
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(1);
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(0);

    // Tick 1: Hold 6000ms selesai -> menghapus huruf dari akhir ("Teater Dekik" -> "Teater Deki")
    stepTicks(1);
    expect(heading.querySelector('.text-primary')).toHaveTextContent('Teater Deki');
    expect(heading.querySelector('.bg-primary')).toBeInTheDocument();

    // Tick 2..12 (11 ticks): hapus habis seluruh teks menjadi "" (Aksara Jawa siap diketik)
    stepTicks(11);
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(0);
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(1);
    expect(heading.querySelector('[lang="jv"]')).toHaveTextContent('');
    expect(heading.querySelector('.bg-stage-noir-ink')).toBeInTheDocument();

    // Tick 13: ketik glif Aksara Jawa pertama "꧋" tanpa menyisakan kata Latin
    stepTicks(1);
    const javaneseTyping = heading.querySelectorAll('[lang="jv"]');
    expect(javaneseTyping).toHaveLength(1);
    expect(javaneseTyping[0]).toHaveTextContent('꧋');
    expect(javaneseTyping[0]).toHaveClass('font-javanese', 'text-stage-noir-ink');
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(0);

    // Tick 14..20 (7 ticks): ketik penuh seluruh Aksara Jawa "꧋ꦠꦼꦲꦠꦼꦂ ꦢꦼꦏꦶꦏ꧀"
    stepTicks(7);
    expect(heading.querySelector('[lang="jv"]')).toHaveTextContent('꧋ꦠꦼꦲꦠꦼꦂ ꦢꦼꦏꦶꦏ꧀');
    expect(heading.querySelector('.bg-stage-noir-ink')).not.toBeInTheDocument();

    // Hold 6000ms -> hapus seluruh 8 glif Aksara Jawa (8 ticks) kembali kosong dalam mode Latin
    stepTicks(8);
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(0);
    expect(heading.querySelectorAll('.text-primary')).toHaveLength(1);
    expect(heading.querySelector('.text-primary')).toHaveTextContent('');

    // Ketik penuh 12 huruf kembali ke "Teater Dekik" (biru)
    stepTicks(12);
    expect(heading.querySelector('.text-primary')).toHaveTextContent('Teater Dekik');
    expect(heading.querySelector('.bg-primary')).not.toBeInTheDocument();
  });

  it('mengizinkan pengguna menghentikan atau mengurangi gerak hero lewat tombol Mode Tenang', () => {
    vi.useFakeTimers();

    const { container } = render(
      <HomeClient
        events={[]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={Date.UTC(2026, 10, 28)}
      />
    );

    const fold = container.querySelector('[data-hero-motion]');
    expect(fold).toHaveAttribute('data-hero-motion', 'calm');

    const video = container.querySelector('video') as HTMLVideoElement;
    const pauseSpy = vi.spyOn(video, 'pause').mockImplementation(() => {});
    Object.defineProperty(video, 'paused', { configurable: true, get: () => false });

    const toggleButton = screen.getByRole('button', { name: /kurangi gerak/i });
    expect(toggleButton).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggleButton);

    expect(fold).toHaveAttribute('data-hero-motion', 'reduced');
    expect(pauseSpy).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: /putar gerak/i })).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // Timer typing harus terkunci di Latin ("Teater Dekik") saat Mode Tenang aktif
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    const heading = screen.getByRole('heading', { level: 1, name: /teater dekik/i });
    expect(heading).toHaveTextContent(/Teater\s*Dekik/);
    expect(heading.querySelectorAll('[lang="jv"]')).toHaveLength(0);
  });
});

describe('HomeClient Jejak Karya Pementasan (Linimasa Sejarah)', () => {
  const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();

  const mockEvents = [
    {
      id: 'ev-done',
      title: 'Sandyakala',
      slug: 'sandyakala',
      creator: 'Teater Dekik',
      date: '2026-04-12T19:00:00.000Z',
      location: 'Gedung Kesenian',
      description: 'Lakon purna pentas.',
    },
    {
      id: 'ev-upcoming',
      title: 'Lakon Masa Depan',
      slug: 'lakon-masa-depan',
      creator: 'Teater Dekik',
      date: '2027-03-10T19:00:00.000Z',
      location: 'Auditorium',
      description: 'Belum berlangsung.',
    },
  ];

  const mockTimeline7Items = [
    { id: 't1', year: '18 Juli 2010', title: 'Awal Mula', desc: 'Berdirinya komunitas.', tag: 'Kelahiran' },
    { id: 't2', year: '2021', title: 'Pentas Pertama', desc: 'Lakon debut panggung.', tag: 'Pementasan' },
    { id: 't3', year: '2023', title: 'Kolaborasi Kota', desc: 'Lintas disiplin seni.', tag: 'Kolaborasi' },
    { id: 't4', year: '2025', title: 'Panggung Terbuka', desc: 'Pentas ruang publik.', tag: 'Eksplorasi' },
    { id: 't5', year: '2026', title: 'Sandyakala', desc: 'Pentas selesai.', tag: 'Karya: Teater Dekik', eventId: 'ev-done' },
    { id: 't6', year: '2026', title: 'Momen Keenam', desc: 'Tidak muncul di beranda.', tag: 'Arsip' },
    { id: 't7', year: '2026', title: 'Momen Ketujuh', desc: 'Juga di halaman tentang.', tag: 'Arsip' },
  ];

  it('menampilkan maksimal 5 item dari Linimasa Sejarah saat merchandise kosong dengan tautan ke /tentang#linimasa dan detail event', () => {
    render(
      <HomeClient
        events={mockEvents}
        merchandise={[]}
        timelineEvents={mockTimeline7Items}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    expect(screen.getByRole('heading', { name: /jejak karya pementasan/i })).toBeInTheDocument();

    const list = screen.getByLabelText('Daftar Jejak Karya Pementasan');
    const links = list.querySelectorAll('a');
    expect(links).toHaveLength(5);

    expect(list).toHaveTextContent('Awal Mula');
    expect(list).toHaveTextContent('Berdirinya komunitas.');
    expect(list).toHaveTextContent('18 Juli 2010 · Kelahiran');
    expect(list).toHaveTextContent('Sandyakala');
    expect(list).not.toHaveTextContent('Momen Keenam');
    expect(list).not.toHaveTextContent('Momen Ketujuh');
    expect(list).not.toHaveTextContent('Lakon Masa Depan');

    expect(links[0]).toHaveAttribute('href', '/tentang#linimasa');
    expect(links[4]).toHaveAttribute('href', '/events/sandyakala');

    const viewAllLink = screen.getByRole('link', { name: /lihat seluruh linimasa/i });
    expect(viewAllLink).toHaveAttribute('href', '/tentang#linimasa');
  });

  it('tetap menampilkan katalog Merchandise ketika merchandise aktif tersedia', () => {
    render(
      <HomeClient
        events={mockEvents}
        merchandise={[
          {
            id: 'm-1',
            name: 'Kaos Teater Dekik',
            slug: 'kaos-teater-dekik',
            price: 95000,
            stock: 10,
            category: 'Busana',
          },
        ]}
        timelineEvents={mockTimeline7Items}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    expect(screen.getByRole('heading', { name: /merchandise dekik/i })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /jejak karya pementasan/i })).not.toBeInTheDocument();
  });
});

describe('HomeClient Sponsor Berjalan (Sponsor & Mitra)', () => {
  const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();

  it('menampilkan marquee sponsor berjalan tepat di bawah Kalender Pementasan dan di atas Manifesto & Linimasa tanpa duplikasi di bawah', () => {
    const { container } = render(
      <HomeClient
        events={[]}
        merchandise={[]}
        sponsors={[
          {
            name: 'Mitra Nusantara---1700.png',
            displayName: 'Mitra Nusantara',
            url: 'https://example.supabase.co/storage/v1/object/public/assets/global/sponsors/Mitra%20Nusantara---1700.png',
          },
          {
            name: 'Kopi Senja---1701.png',
            displayName: 'Kopi Senja',
            url: 'https://example.supabase.co/storage/v1/object/public/assets/global/sponsors/Kopi%20Senja---1701.png',
          },
        ]}
        referenceTime={referenceTime}
      />
    );

    const sponsorSections = screen.getAllByRole('region', { name: /sponsor dan mitra/i });
    expect(sponsorSections).toHaveLength(1);

    const calendarSection = screen.getByRole('region', { name: /jadwal pementasan/i });
    const manifestoSection = screen.getByRole('region', { name: /manifesto dan koleksi/i });
    const sponsorSection = sponsorSections[0];

    expect(
      calendarSection.compareDocumentPosition(sponsorSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      sponsorSection.compareDocumentPosition(manifestoSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    expect(sponsorSection).toHaveClass('bg-paper', 'text-paper-ink');
    const track = container.querySelector('.sponsor-marquee-track') as HTMLElement | null;
    expect(track).toBeInTheDocument();
    expect(track?.style.getPropertyValue('--sponsor-marquee-duration')).toBe('11s');
    expect(sponsorSection.querySelectorAll('.lg\\:w-\\[calc\\(100cqi\\/7\\)\\]').length).toBeGreaterThanOrEqual(16);
    expect(screen.getByRole('heading', { name: /didukung oleh/i })).toBeInTheDocument();
    expect(screen.getByAltText('Sponsor Mitra Nusantara')).toHaveClass('lg:h-20');
    expect(screen.getByAltText('Sponsor Kopi Senja')).toHaveClass('lg:h-20');
  });

  it('menyembunyikan strip sponsor berjalan ketika showSponsors dimatikan di pengaturan', () => {
    render(
      <HomeClient
        events={[]}
        merchandise={[]}
        config={{
          instagram: '',
          youtube: '',
          tiktok: '',
          whatsapp: '',
          email: '',
          bankName: '',
          bankAccountNumber: '',
          bankAccountHolder: '',
          showSponsors: false,
        }}
        sponsors={[
          {
            name: 'Mitra Nusantara---1700.png',
            displayName: 'Mitra Nusantara',
            url: 'https://example.com/mitra.png',
          },
        ]}
        referenceTime={referenceTime}
      />
    );

    expect(screen.queryByRole('region', { name: /sponsor dan mitra/i })).not.toBeInTheDocument();
  });

  it('tetap menampilkan identitas Hero Teater Dekik meskipun terdapat pementasan aktif', () => {
    const { container } = render(
      <HomeClient
        events={[
          {
            id: 'ev-active',
            title: 'Sandyakala',
            slug: 'sandyakala',
            creator: 'Teater Dekik',
            date: '2026-12-15T19:00:00.000Z',
            location: 'Auditorium',
            ticket_tiers: [{ id: 't1', name: 'VIP', price: 50000, available_quota: 20 }],
          },
        ]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={new Date('2026-11-28T12:00:00.000Z').getTime()}
      />
    );

    const heroSection = container.querySelector('section') as HTMLElement;
    const heroScope = within(heroSection);
    expect(heroSection.querySelector('img')).not.toBeInTheDocument();
    expect(heroScope.getByRole('heading', { level: 1, name: /teater dekik/i })).toBeInTheDocument();
    expect(heroScope.getByText(/sma negeri 1 kraksaan/i)).toBeInTheDocument();
    expect(heroScope.getByText(/bersatu, bersama dan terus berkarya/i)).toBeInTheDocument();

    const marqueeSection = container.querySelector('section[aria-label="Sorotan Musim"]');
    expect(marqueeSection).not.toHaveTextContent(/sandyakala/i);

    expect(screen.getByRole('region', { name: /jejak pementasan/i })).toHaveTextContent(
      'Sandyakala'
    );
  });
});

describe('HomeClient Repertoar & Lakon runway', () => {
  const referenceTime = new Date('2026-11-28T12:00:00.000Z').getTime();

  it('memusatkan kartu poster tunggal dengan ukuran proporsional dan menyembunyikan tombol geser', () => {
    render(
      <HomeClient
        events={[
          {
            id: 'ev-panen-anak',
            title: 'Panen Anak',
            slug: 'panen-anak',
            creator: 'Manik Sukadana',
            date: '2026-08-03T19:00:00.000Z',
            location: 'Auditorium Teater WS Rendra, ISI Yogyakarta',
          },
        ]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    const section = screen.getByRole('region', { name: /jejak pementasan/i });
    expect(within(section).queryByRole('button', { name: /geser poster ke kiri/i })).not.toBeInTheDocument();
    expect(within(section).queryByRole('button', { name: /geser poster ke kanan/i })).not.toBeInTheDocument();

    const posterLink = within(section).getByRole('link', { name: /panen anak/i });
    expect(posterLink).toHaveClass('w-[210px]', 'lg:w-[255px]', 'xl:w-[265px]', 'aspect-[9/16]');
    expect(posterLink).not.toHaveClass('xl:w-[450px]');

    const track = posterLink.parentElement as HTMLElement;
    expect(track).toHaveClass('mx-auto', 'flex', 'w-max', 'min-w-full', 'justify-center');
  });

  it('menampilkan tombol navigasi geser ketika terdapat lebih dari satu pementasan', () => {
    render(
      <HomeClient
        events={[
          {
            id: 'ev-1',
            title: 'Panen Anak',
            slug: 'panen-anak',
            creator: 'Manik Sukadana',
            date: '2026-08-03T19:00:00.000Z',
          },
          {
            id: 'ev-2',
            title: 'Sandyakala',
            slug: 'sandyakala',
            creator: 'Teater Dekik',
            date: '2026-12-15T19:00:00.000Z',
          },
        ]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    const section = screen.getByRole('region', { name: /jejak pementasan/i });
    const leftBtn = within(section).getByRole('button', { name: /geser poster ke kiri/i });
    const rightBtn = within(section).getByRole('button', { name: /geser poster ke kanan/i });

    const scrollContainer = section.querySelector('.overflow-x-auto') as HTMLElement;
    const scrollByMock = vi.fn();
    Object.defineProperty(scrollContainer, 'scrollBy', {
      configurable: true,
      value: scrollByMock,
    });

    fireEvent.click(rightBtn);
    expect(scrollByMock).toHaveBeenCalledWith({ left: 285, behavior: 'smooth' });

    fireEvent.click(leftBtn);
    expect(scrollByMock).toHaveBeenCalledWith({ left: -285, behavior: 'smooth' });
  });

  it('tidak menampilkan pementasan berstatus Sudah Selesai di Jadwal Pementasan dan tetap memasukkannya ke Linimasa', () => {
    render(
      <HomeClient
        events={[
          {
            id: 'ev-done-no-time',
            title: 'Panen Anak',
            slug: 'panen-anak',
            creator: 'Manik Sukadana',
            status: 'completed',
            date: '2024-08-17',
            location: 'Auditorium',
          },
          {
            id: 'ev-upcoming-only',
            title: 'Pentas Berikutnya',
            slug: 'pentas-berikutnya',
            creator: 'Teater Dekik',
            status: 'upcoming',
            date: '2026-12-20T19:30:00+07:00',
            location: 'Gedung Kesenian',
          },
        ]}
        merchandise={[]}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    const repertoire = screen.getByRole('region', { name: /jejak pementasan/i });
    expect(within(repertoire).getByText(/17 Agustus 2024 · Arsip/i)).toBeInTheDocument();

    const calendar = screen.getByRole('region', { name: /jadwal pementasan/i });
    expect(within(calendar).getByText('Pentas Berikutnya')).toBeInTheDocument();
    expect(within(calendar).queryByText('Panen Anak')).not.toBeInTheDocument();
    expect(within(calendar).queryByText('Selesai')).not.toBeInTheDocument();

    const timelineList = screen.getByLabelText('Daftar Jejak Karya Pementasan');
    expect(timelineList).toHaveTextContent('Panen Anak');
  });

  it('menampilkan maksimal 5 pementasan terbaru di Jejak Pementasan tepat di bawah Jadwal Pementasan', () => {
    const sevenEvents = [
      { id: 'ev-1', title: 'Pentas 1', slug: 'pentas-1', status: 'completed' as const, date: '2026-07-01' },
      { id: 'ev-2', title: 'Pentas 2', slug: 'pentas-2', status: 'completed' as const, date: '2026-06-01' },
      { id: 'ev-3', title: 'Pentas 3', slug: 'pentas-3', status: 'completed' as const, date: '2026-05-01' },
      { id: 'ev-4', title: 'Pentas 4', slug: 'pentas-4', status: 'completed' as const, date: '2026-04-01' },
      { id: 'ev-5', title: 'Pentas 5', slug: 'pentas-5', status: 'completed' as const, date: '2026-03-01' },
      { id: 'ev-6', title: 'Pentas 6', slug: 'pentas-6', status: 'completed' as const, date: '2026-02-01' },
      { id: 'ev-7', title: 'Pentas 7', slug: 'pentas-7', status: 'completed' as const, date: '2026-01-01' },
    ];

    render(
      <HomeClient
        events={sevenEvents}
        merchandise={[]}
        sponsors={[]}
        referenceTime={referenceTime}
      />
    );

    const calendarSection = screen.getByRole('region', { name: /jadwal pementasan/i });
    const jejakSection = screen.getByRole('region', { name: /jejak pementasan/i });

    expect(
      calendarSection.compareDocumentPosition(jejakSection) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    const posterCards = within(jejakSection).getAllByRole('heading', { level: 2 });
    expect(posterCards).toHaveLength(5);
    expect(within(jejakSection).getByRole('heading', { level: 2, name: 'Pentas 1' })).toBeInTheDocument();
    expect(within(jejakSection).getByRole('heading', { level: 2, name: 'Pentas 5' })).toBeInTheDocument();
    expect(within(jejakSection).queryByRole('heading', { level: 2, name: 'Pentas 6' })).not.toBeInTheDocument();
    expect(within(jejakSection).queryByRole('heading', { level: 2, name: 'Pentas 7' })).not.toBeInTheDocument();
    expect(within(jejakSection).getByRole('link', { name: /semua \(7\)/i })).toHaveAttribute(
      'href',
      '/tentang#linimasa'
    );
  });
});
