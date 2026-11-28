import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import AdminPage from '@/app/admin/page';
import EventsPage from '@/app/admin/events/page';
import AnggotaPage from '@/app/admin/anggota/page';
import TicketsPage from '@/app/admin/tickets/page';
import OrdersPage from '@/app/admin/orders/page';
import DistributionPage from '@/app/admin/distribution/page';
import AdminLinimasaPage from '@/app/admin/linimasa/page';
import AdminSponsorsPage from '@/app/admin/sponsors/page';
import SystemPage from '@/app/admin/system/page';
import { AppSidebar } from '@/components/app-sidebar';
import { SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';

vi.mock('next/navigation', () => ({
  usePathname: () => '/admin',
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
}));

vi.mock('@/lib/revalidate-client', () => ({
  revalidatePublicContent: vi.fn(),
}));

const MOCK_EVENT = {
  id: 'ev-1',
  title: 'Sandyakala',
  slug: 'sandyakala',
  creator: 'Teater Dekik',
  date: '2026-12-01T19:00:00Z',
  location: 'Gedung Kesenian',
  description: 'Lakon utama',
  gmaps_url: '',
};

const MOCK_GUEST = {
  id: 'g-1',
  name: 'Raka Pratama',
  slug: 'raka-pratama',
  category: 'Alumni',
  gender: 'Laki-laki',
  whatsapp: '081234567890',
  created_at: '2026-11-28T00:00:00Z',
};

const MOCK_TIER = {
  id: 't-1',
  event_id: 'ev-1',
  name: 'Reguler',
  price: 25000,
  quota: 100,
  available_quota: 80,
  max_per_order: 4,
  description: 'Kursi reguler',
  is_active: true,
  sort_order: 0,
};

const MOCK_MEMBER = {
  id: 'm-1',
  name: 'Dewi Anggraini',
  generation: 16,
  position: 'Ketua Umum',
  photo_url: '',
};

const MOCK_ORDER = {
  id: 'ord-1',
  order_number: 'TD-001',
  event_id: 'ev-1',
  buyer_name: 'Siti',
  buyer_email: 'siti@example.com',
  buyer_phone: '081234567890',
  total_amount: 50000,
  payment_method: 'transfer',
  payment_status: 'paid',
  payment_proof_url: null,
  expires_at: '2026-12-01T00:00:00Z',
  paid_at: '2026-11-28T01:00:00Z',
  rejected_reason: null,
  created_at: '2026-11-28T00:00:00Z',
  events: { id: 'ev-1', title: 'Sandyakala', date: '2026-12-01T19:00:00Z' },
  tickets: [],
};

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => ({
      select: (_cols?: string, opts?: { count?: string; head?: boolean }) => {
        const directResult =
          table === 'events' && opts?.head
            ? { data: null, count: 1, error: null }
            : { data: [], error: null };

        return {
          then: (
            onFulfilled?: (val: typeof directResult) => unknown,
            onRejected?: (err: unknown) => unknown
          ) => Promise.resolve(directResult).then(onFulfilled, onRejected),
          eq: () => ({
            order: () => ({
              order: () =>
                Promise.resolve({
                  data: table === 'ticket_tiers' ? [MOCK_TIER] : [],
                  error: null,
                }),
            }),
          }),
          order: () => {
            if (table === 'events') return Promise.resolve({ data: [MOCK_EVENT], error: null });
            if (table === 'members') {
              return {
                order: () => Promise.resolve({ data: [MOCK_MEMBER], error: null }),
              };
            }
            if (table === 'guests') return Promise.resolve({ data: [MOCK_GUEST], error: null });
            if (table === 'orders') return Promise.resolve({ data: [MOCK_ORDER], error: null });
            if (table === 'invitations') return Promise.resolve({ data: [], error: null });
            return Promise.resolve({ data: [], error: null });
          },
        };
      },
    }),
    storage: {
      from: () => ({
        download: vi.fn().mockResolvedValue({ data: null }),
        list: vi.fn().mockImplementation((prefix?: string) =>
          Promise.resolve({
            data:
              prefix === 'global/sponsors'
                ? [{ name: 'Mitra Nusantara---170000.png' }]
                : [],
          })
        ),
        getPublicUrl: (path: string) => ({
          data: {
            publicUrl: `https://example.supabase.co/storage/v1/object/public/assets/${path}`,
          },
        }),
      }),
    },
  },
}));

const originalResizeObserver = globalThis.ResizeObserver;
const originalMatchMedia = window.matchMedia;

beforeAll(() => {
  globalThis.ResizeObserver = class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
});

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver;
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: originalMatchMedia,
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

function expectTopToBottomOrder(first: Element, second: Element, third: Element) {
  expect(first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(second.compareDocumentPosition(third) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
}

describe('Admin pages consistent minimalist hierarchy (Stats -> Toolbar -> Table)', () => {
  it('/admin/events menampilkan statistik, pencarian & tambah, lalu tabel', async () => {
    render(<EventsPage />);
    await waitFor(() => expect(screen.getAllByText('Sandyakala').length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Pementasan'),
      screen.getByLabelText('Cari pementasan'),
      screen.getByRole('table')
    );
  });

  it('/admin/anggota menampilkan statistik, pencarian & tambah, lalu tabel', async () => {
    render(<AnggotaPage />);
    await waitFor(() => expect(screen.getAllByText('Dewi Anggraini').length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Anggota'),
      screen.getByLabelText('Cari anggota'),
      screen.getByRole('table')
    );
  });

  it('/admin/tickets menampilkan statistik, pencarian & filter pementasan, lalu daftar tiket', async () => {
    render(<TicketsPage />);
    await waitFor(() => expect(screen.getAllByText('Reguler').length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Tiket'),
      screen.getByLabelText('Cari kategori tiket'),
      screen.getByText('Reguler')
    );
  });

  it('/admin/orders menampilkan statistik, pencarian & filter status, lalu tabel pesanan', async () => {
    render(<OrdersPage />);
    await waitFor(() => expect(screen.getAllByText('TD-001').length).toBeGreaterThan(0));

    expect(screen.getByRole('combobox', { name: 'Filter status pesanan' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Pesanan'),
      screen.getByLabelText('Cari pesanan'),
      screen.getByRole('table')
    );
  });

  it('/admin/distribution menampilkan statistik, pencarian & filter, lalu tabel distribusi', async () => {
    render(<DistributionPage />);
    await waitFor(() => expect(screen.getAllByText('Raka Pratama').length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Distribusi'),
      screen.getByLabelText('Cari nama tamu undangan'),
      screen.getByText('Raka Pratama')
    );
  });

  it('/admin/linimasa menampilkan statistik, pencarian & filter, lalu tabel linimasa', async () => {
    render(<AdminLinimasaPage />);
    await waitFor(() => expect(screen.getAllByText(/Awal Mula/i).length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Linimasa'),
      screen.getByLabelText('Cari momen linimasa'),
      screen.getByRole('table')
    );
  });

  it('/admin menampilkan statistik, pencarian & filter dropdown, lalu tabel transaksi', async () => {
    render(<AdminPage />);
    await waitFor(() => expect(screen.getAllByText('TD-001').length).toBeGreaterThan(0));

    expect(screen.getByRole('combobox', { name: 'Filter status dasbor' })).toBeInTheDocument();
    expect(screen.queryByRole('tablist')).not.toBeInTheDocument();

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Dasbor'),
      screen.getByLabelText('Cari transaksi dasbor'),
      screen.getByRole('table')
    );
  });

  it('AppSidebar merender logo tanpa border atau ring pembingkai', () => {
    render(
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar user={{ name: 'Admin', email: 'admin@teaterdekik.local' }} onLogout={vi.fn()} />
        </SidebarProvider>
      </TooltipProvider>
    );

    const logoImg = screen.getByAltText('Teater Dekik');
    const logoWrapper = logoImg.parentElement;

    expect(logoWrapper).toHaveClass('border-0', 'ring-0');
    expect(logoWrapper).not.toHaveClass('border-border', 'bg-card');
    expect(logoImg).toHaveClass('border-0', 'ring-0');
    expect(screen.getByRole('link', { name: /sponsor & mitra/i })).toHaveAttribute(
      'href',
      '/admin/sponsors'
    );
  });

  it('/admin/sponsors menampilkan statistik, pencarian & cakupan sponsor, lalu tabel sponsor', async () => {
    render(<AdminSponsorsPage />);
    await waitFor(() => expect(screen.getAllByText('Mitra Nusantara').length).toBeGreaterThan(0));

    expect(screen.getByRole('combobox', { name: 'Pilih cakupan sponsor' })).toBeInTheDocument();
    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Sponsor'),
      screen.getByLabelText('Cari sponsor'),
      screen.getByRole('table')
    );
  });

  it('/admin/system menampilkan statistik, pencarian & filter kategori, lalu tabel pengaturan', async () => {
    render(<SystemPage />);
    await waitFor(() => expect(screen.getAllByText('WhatsApp Admin / Helpdesk').length).toBeGreaterThan(0));

    expectTopToBottomOrder(
      screen.getByLabelText('Statistik Sistem'),
      screen.getByLabelText('Cari pengaturan sistem'),
      screen.getByRole('table')
    );
  });
});
