import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { PublicNavbar } from './PublicNavbar';

// Mock next/navigation
vi.mock('next/navigation', () => ({
  usePathname: () => '/',
}));

// Mock next/image
vi.mock('next/image', () => ({
  default: ({ src, alt, ...props }: ComponentProps<'img'>) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} {...props} />
  ),
}));

// Mock next/link
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children?: ReactNode } & ComponentProps<'a'>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

// Mock framer-motion
vi.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: { children?: ReactNode } & ComponentProps<'div'>) => (
      <div {...props}>{children}</div>
    ),
  },
  AnimatePresence: ({ children }: { children?: ReactNode }) => <>{children}</>,
}));

// Mock lucide-react icons
vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="arrow-right-icon" />,
  Menu: () => <span data-testid="menu-icon" />,
  X: () => <span data-testid="close-icon" />,
  Ticket: () => <span data-testid="ticket-icon" />,
}));

describe('PublicNavbar Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render centered brand link, menu button, and ticketing actions, and show nav links inside drawer', () => {
    render(<PublicNavbar />);

    expect(screen.getByText('Teater Dekik')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /teater dekik — beranda/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: /menu navigasi/i })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /cek tiket/i })).toHaveAttribute('href', '/orders');
    expect(screen.getAllByRole('link', { name: /beli tiket/i })[0]).toBeInTheDocument();

    // Menu links only appear inside the opened menu drawer
    expect(screen.queryByRole('link', { name: /pementasan/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /menu navigasi/i }));
    expect(screen.getByRole('link', { name: /^pementasan$/i })).toHaveAttribute('href', '/events');
    expect(screen.getByRole('link', { name: /^merchandise$/i })).toHaveAttribute('href', '/merchandise');
    expect(screen.getByRole('link', { name: /^galeri$/i })).toHaveAttribute('href', '/galeri');
    expect(screen.getByRole('link', { name: /^kisah kami$/i })).toHaveAttribute('href', '/tentang');
    expect(screen.getByRole('link', { name: /^tiket saya$/i })).toHaveAttribute('href', '/orders');
  });

  it('should forward custom ticketHref prop to checkout button', () => {
    render(<PublicNavbar ticketHref="/events/lakon-senja/checkout" />);

    expect(screen.getAllByRole('link', { name: /beli tiket/i })[0]).toHaveAttribute(
      'href',
      '/events/lakon-senja/checkout'
    );
  });

  it('should not render "Admin" link in desktop navigation', () => {
    render(<PublicNavbar />);

    expect(screen.queryByRole('link', { name: /^admin$/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/^admin$/i)).not.toBeInTheDocument();
  });

  it('should not render "Akses Admin" link in mobile menu drawer', () => {
    render(<PublicNavbar />);

    const menuButton = screen.getByRole('button', { name: /menu navigasi/i });
    fireEvent.click(menuButton);

    expect(screen.getByRole('link', { name: /^beranda$/i })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /akses admin/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/akses admin/i)).not.toBeInTheDocument();
  });

  it('should expose custom highlightTitle inside opened editorial drawer without exposing Admin', () => {
    render(<PublicNavbar highlightTitle="Lakon Senja" />);

    const menuButton = screen.getByRole('button', { name: /menu navigasi/i });
    fireEvent.click(menuButton);

    expect(screen.getByRole('button', { name: /tutup menu navigasi/i })).toBeInTheDocument();
    expect(screen.getByText(/sorotan: lakon senja/i)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /admin/i })).not.toBeInTheDocument();
  });
});
