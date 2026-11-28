'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import {
  Camera,
  ChevronDown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { submitTicketCheckIn } from '@/lib/checkin-client';
import { QRScannerModal } from '@/app/components/QRScannerModal';

interface NavbarProps {
  onLogout: () => void;
}

interface AdminMenuLink {
  href: string;
  label: string;
  desc: string;
  badgeKey?: 'pendingOrders';
}

interface AdminMenuGroup {
  id: string;
  label: string;
  items: AdminMenuLink[];
}

const OVERVIEW_ITEM = { href: '/admin', label: 'Ringkasan' };

const MENU_GROUPS: AdminMenuGroup[] = [
  {
    id: 'pementasan',
    label: 'Pementasan',
    items: [
      {
        href: '/admin/events',
        label: 'Kelola Pementasan',
        desc: 'Jadwal, lokasi & informasi lakon',
      },
      {
        href: '/admin/design',
        label: 'Studio Visual',
        desc: 'Poster, audio, logo, sponsor & cast',
      },
    ],
  },
  {
    id: 'penjualan',
    label: 'Penjualan',
    items: [
      {
        href: '/admin/tickets',
        label: 'Kategori Tiket',
        desc: 'Harga, kuota & masa penjualan',
      },
      {
        href: '/admin/orders',
        label: 'Pesanan',
        desc: 'Verifikasi transfer & E-Tiket',
        badgeKey: 'pendingOrders',
      },
      {
        href: '/admin/merchandise',
        label: 'Merchandise',
        desc: 'Katalog produk & cinderamata',
      },
    ],
  },
  {
    id: 'undangan',
    label: 'Undangan Digital',
    items: [
      {
        href: '/admin/guests',
        label: 'Daftar Tamu',
        desc: 'Data tamu undangan khusus',
      },
      {
        href: '/admin/distribution',
        label: 'Kirim Undangan',
        desc: 'Distribusi tautan & WhatsApp',
      },
      {
        href: '/admin/rsvp',
        label: 'RSVP & Check-In',
        desc: 'Status hadir & pemindaian QR',
      },
    ],
  },
  {
    id: 'sistem',
    label: 'Komunitas',
    items: [
      {
        href: '/admin/anggota',
        label: 'Keturunan Dekik',
        desc: 'Direktori anggota & kru teater',
      },
      {
        href: '/admin/linimasa',
        label: 'Linimasa Sejarah',
        desc: 'Tonggak sejarah & histori pementasan',
      },
      {
        href: '/admin/sponsors',
        label: 'Sponsor & Mitra',
        desc: 'Kelola logo sponsor beranda & pementasan',
      },
      {
        href: '/admin/system',
        label: 'Sistem',
        desc: 'Kontak, rekening bank & gate',
      },
    ],
  },
];

function isPathActive(pathname: string, href: string): boolean {
  if (href === '/admin') return pathname === '/admin';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navbar({ onLogout }: NavbarProps) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const navContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    let active = true;
    const fetchPendingCount = async () => {
      try {
        const { count } = await supabase
          .from('orders')
          .select('id', { count: 'exact', head: true })
          .eq('payment_status', 'pending');

        if (active && typeof count === 'number') {
          setPendingOrdersCount(count);
        }
      } catch {}
    };

    void fetchPendingCount();
    return () => {
      active = false;
    };
  }, [pathname]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
        setOpenGroupId(null);
      }
    };
    const onMouseDown = (e: MouseEvent) => {
      if (
        navContainerRef.current &&
        !navContainerRef.current.contains(e.target as Node)
      ) {
        setOpenGroupId(null);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('mousedown', onMouseDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('mousedown', onMouseDown);
    };
  }, []);

  const allItems = MENU_GROUPS.flatMap((group) => group.items);
  const activeSubmenu = isPathActive(pathname, OVERVIEW_ITEM.href)
    ? OVERVIEW_ITEM
    : allItems.find((item) => isPathActive(pathname, item.href));

  return (
    <>
      <header className="fixed top-0 left-0 right-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
        <div
          ref={navContainerRef}
          className={cn(
            'mx-auto max-w-7xl pointer-events-auto flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center gap-3 rounded-panel px-3.5 sm:px-4 transition-all duration-300 relative',
            scrolled ? 'mac-glass-elevated h-14' : 'mac-glass h-15'
          )}
        >
          <Link
            href="/admin"
            onClick={() => setOpenGroupId(null)}
            className="flex shrink-0 items-center gap-2.5 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 rounded-control pr-1 lg:justify-self-start"
          >
            <div className="relative flex items-center justify-center overflow-hidden rounded-control border-0 ring-0 shrink-0">
              <Image
                src="/logo.png"
                alt="Teater Dekik Logo"
                width={36}
                height={36}
                className="w-8 h-8 object-cover border-0 ring-0 transition-transform duration-300 group-hover:scale-105"
                priority
              />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-cormorant tracking-[0.14em] text-sm sm:text-base font-semibold text-content whitespace-nowrap">
                TEATER DEKIK
              </span>
              <span className="text-nano text-content-muted font-medium tracking-wide hidden sm:block">
                {activeSubmenu ? `Admin • ${activeSubmenu.label}` : 'Panel Admin'}
              </span>
            </div>
          </Link>

          <nav
            aria-label="Navigasi Admin"
            className="hidden lg:flex items-center justify-center gap-1 justify-self-center"
          >
            <Link
              href={OVERVIEW_ITEM.href}
              onClick={() => setOpenGroupId(null)}
              className={cn(
                'inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-compact text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50',
                isPathActive(pathname, OVERVIEW_ITEM.href)
                  ? 'bg-primary-soft text-primary-content'
                  : 'text-content-muted hover:text-content hover:bg-glass-hover'
              )}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{OVERVIEW_ITEM.label}</span>
            </Link>

            {MENU_GROUPS.map((group) => {
              const groupIsActive = group.items.some((item) =>
                isPathActive(pathname, item.href)
              );
              const isOpen = openGroupId === group.id;
              const groupPendingCount = group.items.some(
                (i) => i.badgeKey === 'pendingOrders'
              )
                ? pendingOrdersCount
                : 0;

              return (
                <div key={group.id} className="relative">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-haspopup="menu"
                    onClick={() =>
                      setOpenGroupId((prev) => (prev === group.id ? null : group.id))
                    }
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-compact text-xs font-medium tracking-wide transition-all duration-200 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer',
                      groupIsActive || isOpen
                        ? 'bg-primary-soft text-primary-content'
                        : 'text-content-muted hover:text-content hover:bg-glass-hover'
                    )}
                  >
                    <span>{group.label}</span>
                    {groupPendingCount > 0 && (
                      <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-primary text-primary-foreground px-1 text-nano font-bold tabular-nums">
                        {groupPendingCount}
                      </span>
                    )}
                    <ChevronDown
                      className={cn(
                        'w-3 h-3 transition-transform duration-200',
                        isOpen && 'rotate-180'
                      )}
                    />
                  </button>

                  {isOpen && (
                    <div
                      role="menu"
                      aria-label={`Submenu ${group.label}`}
                      className="absolute left-0 top-full mt-2 w-64 mac-glass-elevated rounded-panel p-1.5 shadow-elevated z-50 animate-in fade-in slide-in-from-top-1 duration-150"
                    >
                      {group.items.map((item) => {
                        const active = isPathActive(pathname, item.href);
                        const itemBadge =
                          item.badgeKey === 'pendingOrders' ? pendingOrdersCount : 0;

                        return (
                          <Link
                            key={item.href}
                            role="menuitem"
                            href={item.href}
                            onClick={() => setOpenGroupId(null)}
                            className={cn(
                              'flex items-start justify-between gap-2.5 rounded-control px-3 py-2 transition-colors',
                              active
                                ? 'bg-primary-soft border border-primary-border text-primary-content'
                                : 'text-content-secondary border border-transparent hover:bg-glass-hover hover:text-content'
                            )}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold leading-snug">
                                {item.label}
                              </div>
                              <div className="text-nano text-content-subtle truncate mt-0.5">
                                {item.desc}
                              </div>
                            </div>
                            {itemBadge > 0 && (
                              <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-pill bg-primary text-primary-foreground px-1.5 text-nano font-bold tabular-nums">
                                {itemBadge}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 lg:justify-self-end">
            {activeSubmenu && (
              <span className="lg:hidden inline-flex items-center rounded-pill border border-primary-border bg-primary-soft px-2.5 py-1 text-micro font-medium text-primary-content">
                {activeSubmenu.label}
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setOpenGroupId(null);
                setIsScannerOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-control border border-primary-border bg-primary-soft text-primary-content hover:bg-primary hover:text-primary-foreground text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
              aria-label="Scan QR Tiket"
              title="Scan QR Check-In"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Scan QR</span>
            </button>

            <Link
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-glass-subtle text-content-secondary hover:bg-glass-hover hover:text-content transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
              aria-label="Lihat situs publik"
              title="Lihat Situs Publik"
            >
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="lg:hidden inline-flex h-9 w-9 items-center justify-center rounded-control border border-line bg-glass-subtle text-content-secondary hover:bg-glass-hover hover:text-content transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 cursor-pointer"
              aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 items-center gap-1.5 px-2.5 sm:px-3 rounded-control border border-danger-border bg-danger-soft text-danger hover:bg-danger-solid/20 hover:border-danger/50 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger/50 cursor-pointer"
              aria-label="Keluar dari panel admin"
              title="Keluar"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Keluar</span>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-30 lg:hidden bg-backdrop backdrop-blur-xs pointer-events-auto"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative mx-auto max-w-7xl mt-2.5 lg:hidden pointer-events-auto z-40 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="mac-glass-elevated rounded-panel p-3.5 max-h-[calc(100dvh-6rem)] overflow-y-auto space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      'flex items-center justify-between px-3.5 py-2.5 rounded-control text-xs font-medium tracking-wide transition-all',
                      isPathActive(pathname, '/admin')
                        ? 'bg-primary-soft text-primary-content border border-primary-border'
                        : 'text-content-secondary border border-line-subtle bg-glass-subtle hover:bg-glass-hover hover:text-content'
                    )}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <LayoutDashboard className="w-3.5 h-3.5" />
                      Ringkasan
                    </span>
                    {isPathActive(pathname, '/admin') && (
                      <span className="h-1.5 w-1.5 rounded-pill bg-primary" />
                    )}
                  </Link>
                  <Link
                    href="/"
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center justify-between px-3.5 py-2.5 rounded-control text-xs font-medium tracking-wide text-content-secondary border border-line-subtle bg-glass-subtle hover:bg-glass-hover hover:text-content transition-all"
                  >
                    <span>Situs Publik</span>
                    <ExternalLink className="w-3.5 h-3.5 text-content-subtle" />
                  </Link>
                </div>

                <nav aria-label="Menu Mobile Admin" className="space-y-3">
                  {MENU_GROUPS.map((group) => (
                    <div key={group.id} className="space-y-1.5">
                      <p className="px-1 text-nano font-semibold uppercase tracking-widest text-content-subtle">
                        {group.label}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                        {group.items.map((item) => {
                          const active = isPathActive(pathname, item.href);
                          const itemBadge =
                            item.badgeKey === 'pendingOrders' ? pendingOrdersCount : 0;

                          return (
                            <Link
                              key={item.href}
                              href={item.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className={cn(
                                'flex items-center justify-between px-3 py-2.5 rounded-control text-xs font-medium tracking-wide transition-all',
                                active
                                  ? 'bg-primary-soft text-primary-content border border-primary-border'
                                  : 'text-content-secondary border border-line-subtle bg-glass-subtle hover:bg-glass-hover hover:text-content'
                              )}
                            >
                              <span className="truncate">{item.label}</span>
                              {itemBadge > 0 ? (
                                <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-pill bg-primary text-primary-foreground px-1 text-nano font-bold tabular-nums">
                                  {itemBadge}
                                </span>
                              ) : (
                                active && (
                                  <span className="h-1.5 w-1.5 rounded-pill bg-primary shrink-0" />
                                )
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </nav>
              </div>
            </div>
          </>
        )}
      </header>

      <QRScannerModal
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onCheckIn={(scannedCode) => submitTicketCheckIn(scannedCode)}
      />
    </>
  );
}
