import { describe, expect, it, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import React, { useState } from 'react';
import '@testing-library/jest-dom';
import {
  AdminBreadcrumbProvider,
  useAdminBreadcrumb,
} from '@/components/admin-breadcrumb-context';
import { SiteHeader } from '@/components/site-header';

let mockPathname = '/admin';

vi.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
}));

vi.mock('@/components/ui/sidebar', () => ({
  SidebarTrigger: () => <button type="button" aria-label="Toggle Sidebar" />,
}));

function ContextualSubViewHarness() {
  const [selectedTitle, setSelectedTitle] = useState<string | null>('Sandyakala');

  useAdminBreadcrumb(
    selectedTitle
      ? {
          parentOnClick: () => setSelectedTitle(null),
          trail: [{ label: selectedTitle }],
        }
      : null,
  );

  return <div data-testid="active-selection">{selectedTitle ?? 'LIST'}</div>;
}

describe('SiteHeader breadcrumb', () => {
  beforeEach(() => {
    mockPathname = '/admin';
  });

  it('menampilkan breadcrumb Dasbor Utama pada rute /admin', () => {
    render(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );

    const adminLink = screen.getByRole('link', { name: 'Admin' });
    expect(adminLink).toHaveAttribute('href', '/admin');
    expect(screen.getByText('Dasbor Utama')).toHaveAttribute('aria-current', 'page');
  });

  it('menghindari duplikasi grup untuk hub utama seperti /admin/events dan /admin/system', () => {
    mockPathname = '/admin/events';
    const { rerender } = render(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );

    expect(screen.queryByText('Pementasan')).not.toBeInTheDocument();
    expect(screen.getByText('Kelola Pementasan')).toHaveAttribute('aria-current', 'page');

    mockPathname = '/admin/system';
    rerender(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );

    expect(screen.queryByText('Sistem')).not.toBeInTheDocument();
    expect(screen.getByText('Pengaturan Sistem')).toHaveAttribute('aria-current', 'page');
  });

  it('menjadikan segmen grup dapat diklik ke hub grup terkait', () => {
    mockPathname = '/admin/tickets';
    const { rerender } = render(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );

    expect(screen.getByRole('link', { name: 'Penjualan' })).toHaveAttribute(
      'href',
      '/admin/orders',
    );
    expect(screen.getByText('Kategori Tiket')).toHaveAttribute('aria-current', 'page');

    mockPathname = '/admin/distribution';
    rerender(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );
    expect(screen.getByRole('link', { name: 'Undangan' })).toHaveAttribute(
      'href',
      '/admin/guests',
    );
    expect(screen.getByText('Kirim Undangan')).toHaveAttribute('aria-current', 'page');

    mockPathname = '/admin/sponsors';
    rerender(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );
    expect(screen.getByRole('link', { name: 'Konten' })).toHaveAttribute(
      'href',
      '/admin/anggota',
    );
    expect(screen.getByText('Sponsor & Mitra')).toHaveAttribute('aria-current', 'page');
  });

  it('menampilkan sub-konteks dinamis dan mengembalikan tampilan saat induk diklik', () => {
    mockPathname = '/admin/events';

    render(
      <AdminBreadcrumbProvider>
        <SiteHeader />
        <ContextualSubViewHarness />
      </AdminBreadcrumbProvider>,
    );

    const nav = within(screen.getByRole('navigation', { name: 'breadcrumb' }));
    const parentButton = nav.getByRole('button', { name: 'Kelola Pementasan' });
    expect(parentButton).toBeInTheDocument();
    expect(nav.getByText('Sandyakala')).toHaveAttribute('aria-current', 'page');

    fireEvent.click(parentButton);

    expect(screen.getByTestId('active-selection')).toHaveTextContent('LIST');
    expect(nav.queryByText('Sandyakala')).not.toBeInTheDocument();
    expect(nav.getByText('Kelola Pementasan')).toHaveAttribute('aria-current', 'page');
  });

  it('mengabaikan override rute lama secara otomatis saat pathname berubah', () => {
    mockPathname = '/admin/events';

    const { rerender } = render(
      <AdminBreadcrumbProvider>
        <SiteHeader />
        <ContextualSubViewHarness />
      </AdminBreadcrumbProvider>,
    );

    const nav = within(screen.getByRole('navigation', { name: 'breadcrumb' }));
    expect(nav.getByText('Sandyakala')).toHaveAttribute('aria-current', 'page');

    mockPathname = '/admin/guests';
    rerender(
      <AdminBreadcrumbProvider>
        <SiteHeader />
      </AdminBreadcrumbProvider>,
    );

    expect(nav.queryByText('Sandyakala')).not.toBeInTheDocument();
    expect(nav.getByText('Daftar Tamu')).toHaveAttribute('aria-current', 'page');
  });
});
