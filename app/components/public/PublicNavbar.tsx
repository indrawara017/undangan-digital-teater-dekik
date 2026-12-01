'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { OptimizedImage } from '@/components/ui/optimized-image';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Menu, X, Ticket } from 'lucide-react';

const navLinks = [
  { href: '/events', label: 'Pementasan' },
  { href: '/merchandise', label: 'Merchandise' },
  { href: '/galeri', label: 'Galeri' },
  { href: '/keturunan', label: 'Keturunan' },
  { href: '/tentang', label: 'Kisah Kami' },
];

const secondaryLinks = [
  { href: '/orders', label: 'Tiket Saya' },
  { href: '/faq', label: 'FAQ & Pusat Bantuan' },
];

export interface PublicNavbarProps {
  ticketHref?: string;
  highlightTitle?: string;
  highlightImage?: string;
  highlightHref?: string;
  highlightDate?: string;
}

export function PublicNavbar({
  ticketHref = '/events',
  highlightTitle,
  highlightImage,
  highlightHref,
  highlightDate,
}: PublicNavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [highlightImgError, setHighlightImgError] = useState(false);
  const pathname = usePathname();

  const isHeroTopRoute =
    pathname === '/' ||
    pathname === '/events' ||
    (pathname.startsWith('/events/') && !pathname.endsWith('/checkout'));

  useEffect(() => {
    const updateScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    const rafId = window.requestAnimationFrame(updateScroll);
    window.addEventListener('scroll', updateScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', updateScroll);
    };
  }, []);

  useEffect(() => {
    if (!drawerOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [drawerOpen]);

  const showTransparentHeader = isHeroTopRoute && !scrolled;
  const showMobileBottomBar =
    !drawerOpen &&
    !pathname.startsWith('/orders') &&
    !pathname.endsWith('/checkout');

  const mobileContextAction = pathname.startsWith('/events')
    ? { href: '/galeri', label: 'Galeri Pementasan' }
    : pathname.startsWith('/merchandise')
      ? { href: '/events', label: 'Jadwal Pentas' }
      : { href: '/events', label: 'Semua Pentas' };

  return (
    <>
      <header
        data-scrolled={scrolled ? 'true' : 'false'}
        className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 font-geist text-stage-noir-ink ${
          showTransparentHeader
            ? 'bg-transparent border-b border-transparent'
            : 'bg-stage-noir/92 backdrop-blur-md border-b border-stage-noir-line'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 h-16">
            {/* Left Zone: Prominent Drawer Trigger */}
            <div className="flex items-center justify-self-start">
              <button
                type="button"
                onClick={() => setDrawerOpen((prev) => !prev)}
                className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-sharp border border-stage-noir-ink/35 bg-stage-noir/65 backdrop-blur-sm shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-stage-noir-ink hover:border-primary hover:bg-stage-noir/90 hover:text-primary transition-colors cursor-pointer"
                aria-label="Menu navigasi"
                aria-expanded={drawerOpen}
                aria-controls="public-mobile-menu"
              >
                {drawerOpen ? (
                  <X className="size-4 shrink-0" />
                ) : (
                  <Menu className="size-4 shrink-0" />
                )}
                <span>Menu</span>
              </button>
            </div>

            {/* Center Zone: Logo + Teater Dekik Wordmark */}
            <Link
              href="/"
              aria-label="Teater Dekik — Beranda"
              aria-current={pathname === '/' ? 'page' : undefined}
              className="flex items-center justify-center gap-2 sm:gap-2.5 justify-self-center group"
            >
              <div className="relative w-7 h-7 sm:w-8 sm:h-8 overflow-hidden rounded-pill ring-1 ring-stage-noir-line group-hover:ring-primary transition-all shrink-0 bg-surface">
                <Image
                  src="/logo.png"
                  alt="Teater Dekik"
                  width={32}
                  height={32}
                  className="object-cover rounded-pill w-full h-full"
                />
              </div>
              <span className="text-stage-noir-ink group-hover:text-primary transition-colors font-semibold text-xs sm:text-sm uppercase tracking-[0.12em] sm:tracking-[0.18em] whitespace-nowrap">
                Teater Dekik
              </span>
            </Link>

            {/* Right Zone: Ticket Lookup & Direct Checkout CTA */}
            <div className="flex items-center gap-2.5 sm:gap-4 justify-self-end shrink-0">
              <Link
                href="/orders"
                aria-current={pathname.startsWith('/orders') ? 'page' : undefined}
                className={`hidden md:inline-flex items-center gap-1.5 text-micro font-medium uppercase tracking-[0.12em] lg:tracking-[0.16em] transition-colors whitespace-nowrap ${
                  pathname.startsWith('/orders')
                    ? 'text-primary'
                    : 'text-stage-noir-muted hover:text-stage-noir-ink'
                }`}
              >
                <Ticket className="size-3.5" />
                <span>Cek Tiket</span>
              </Link>

              <Link
                href={ticketHref}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-sharp bg-paper text-paper-ink text-nano sm:text-micro font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
              >
                <span>Beli Tiket</span>
                <ArrowRight className="size-3 sm:size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Silo-Inspired Full-Screen Editorial Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            id="public-mobile-menu"
            className="fixed inset-0 z-50 bg-drawer-surface text-drawer-ink overflow-y-auto overscroll-contain flex flex-col justify-between"
          >
            {/* Top Drawer Bar — Identik dengan Navbar Utama */}
            <div className="bg-stage-noir text-stage-noir-ink border-b border-stage-noir-line font-geist">
              <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 h-16">
                  {/* Left Zone: Close Drawer Button */}
                  <div className="flex items-center justify-self-start">
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-sharp border border-stage-noir-ink/35 bg-stage-noir/65 backdrop-blur-sm shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-stage-noir-ink hover:border-primary hover:bg-stage-noir/90 hover:text-primary transition-colors cursor-pointer"
                      aria-label="Tutup menu navigasi"
                    >
                      <X className="size-4 shrink-0" />
                      <span>Tutup</span>
                    </button>
                  </div>

                  {/* Center Zone: Logo + Teater Dekik Wordmark */}
                  <Link
                    href="/"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-center gap-2 sm:gap-2.5 justify-self-center group"
                  >
                    <div className="relative w-7 h-7 sm:w-8 sm:h-8 overflow-hidden rounded-pill ring-1 ring-stage-noir-line group-hover:ring-primary transition-all shrink-0 bg-surface">
                      <Image
                        src="/logo.png"
                        alt="Logo Teater Dekik"
                        width={32}
                        height={32}
                        className="object-cover rounded-pill w-full h-full"
                      />
                    </div>
                    <span className="text-stage-noir-ink group-hover:text-primary transition-colors font-semibold text-xs sm:text-sm uppercase tracking-[0.12em] sm:tracking-[0.18em] whitespace-nowrap">
                      Teater Dekik
                    </span>
                  </Link>

                  {/* Right Zone: Ticket Lookup & Direct Checkout CTA */}
                  <div className="flex items-center gap-2.5 sm:gap-4 justify-self-end shrink-0">
                    <Link
                      href="/orders"
                      onClick={() => setDrawerOpen(false)}
                      aria-current={pathname.startsWith('/orders') ? 'page' : undefined}
                      className={`hidden md:inline-flex items-center gap-1.5 text-micro font-medium uppercase tracking-[0.12em] lg:tracking-[0.16em] transition-colors whitespace-nowrap ${
                        pathname.startsWith('/orders')
                          ? 'text-primary'
                          : 'text-stage-noir-muted hover:text-stage-noir-ink'
                      }`}
                    >
                      <Ticket className="size-3.5" />
                      <span>Cek Tiket</span>
                    </Link>

                    <Link
                      href={ticketHref}
                      onClick={() => setDrawerOpen(false)}
                      className="inline-flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3.5 py-2 rounded-sharp bg-paper text-paper-ink text-nano sm:text-micro font-semibold uppercase tracking-[0.12em] sm:tracking-[0.14em] hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap"
                    >
                      <span>Beli Tiket</span>
                      <ArrowRight className="size-3 sm:size-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* Drawer Main Content */}
            <div className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 flex flex-col gap-8 sm:gap-10">
                <div className="flex flex-col gap-2 sm:gap-3">
                  {[{ href: '/', label: 'Beranda' }, ...navLinks].map((link) => {
                    const isActive =
                      pathname === link.href ||
                      (link.href !== '/' && pathname.startsWith(`${link.href}/`));
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setDrawerOpen(false)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-fit text-[clamp(1.75rem,7vw,3.25rem)] font-bold tracking-tight leading-[1.08] transition-colors ${
                          isActive
                            ? 'text-cobalt italic'
                            : 'text-drawer-ink hover:text-cobalt'
                        }`}
                      >
                        {link.label}
                      </Link>
                    );
                  })}
                </div>

                <div className="border-t border-drawer-line pt-6 flex flex-col gap-3">
                  {secondaryLinks.map((link) => (
                    <Link
                      key={link.href}
                      href={link.href}
                      onClick={() => setDrawerOpen(false)}
                      className="w-fit inline-flex items-center gap-2 text-lg sm:text-xl font-medium text-paper-muted hover:text-drawer-ink transition-colors"
                    >
                      <ArrowRight className="size-4" />
                      <span>{link.label}</span>
                    </Link>
                  ))}
                  <Link
                    href={ticketHref}
                    onClick={() => setDrawerOpen(false)}
                    className="mt-2 inline-flex w-fit items-center gap-3 px-5 py-3 bg-stage-noir text-stage-noir-ink text-xs font-semibold uppercase tracking-[0.16em] hover:bg-cobalt transition-colors"
                  >
                    <Ticket className="size-4" />
                    <span>Beli Tiket Pementasan</span>
                  </Link>
                </div>
              </div>

              {/* Desktop Editorial Program Card */}
              <div className="hidden lg:flex lg:col-span-5 flex-col items-end justify-center">
                <Link
                  href={highlightHref || '/events'}
                  onClick={() => setDrawerOpen(false)}
                  className="group w-full max-w-sm border border-drawer-line bg-stage-noir text-stage-noir-ink overflow-hidden transition-colors hover:border-cobalt"
                >
                  {highlightImage && !highlightImgError ? (
                    <div className="relative aspect-[4/5] w-full overflow-hidden bg-stage-noir-surface border-b border-stage-noir-line">
                      <OptimizedImage
                        src={highlightImage}
                        alt={highlightTitle || 'Sorotan Pementasan Teater Dekik'}
                        fill
                        sizes="384px"
                        className="object-cover opacity-90 group-hover:opacity-100 group-hover:scale-[1.03] transition-all duration-500"
                        onError={() => setHighlightImgError(true)}
                      />
                    </div>
                  ) : (
                    <div className="p-8 border-b border-stage-noir-line bg-stage-noir flex flex-col items-start justify-between gap-8 min-h-[260px]">
                      <div className="flex items-center gap-3">
                        <div className="relative w-10 h-10 overflow-hidden rounded-pill ring-1 ring-stage-noir-line bg-surface shrink-0">
                          <Image
                            src="/logo.png"
                            alt="Logo Teater Dekik"
                            width={40}
                            height={40}
                            className="object-cover rounded-pill w-full h-full"
                          />
                        </div>
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-stage-noir-ink">
                            Teater Dekik
                          </p>
                          <p className="text-nano font-mono uppercase tracking-[0.14em] text-stage-noir-muted">
                            SMAN 1 Kraksaan · Sejak 2010
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <p className="font-serif-editorial italic text-2xl leading-snug text-stage-noir-ink">
                          &ldquo;Bersatu, Bersama dan Terus Berkarya&rdquo;
                        </p>
                        <p className="text-xs text-stage-noir-muted leading-relaxed">
                          Ruang belajar seni peran, sastra, tata panggung, dan arsip karya lintas keturunan.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="p-5 flex items-center justify-between gap-4 bg-stage-noir">
                    <div className="min-w-0">
                      <p className="text-nano font-mono uppercase tracking-[0.16em] text-stage-noir-muted truncate">
                        {highlightTitle ? `Sorotan: ${highlightTitle}` : 'Jadwal & Arsip Pementasan'}
                      </p>
                      {highlightDate && (
                        <p className="text-xs text-stage-noir-ink/80 mt-1 font-mono">
                          {highlightDate}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="size-4 shrink-0 text-stage-noir-muted group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                  </div>
                </Link>
              </div>
            </div>

            <div className="border-t border-drawer-line py-4 px-4 sm:px-6 lg:px-8 text-center text-micro font-mono uppercase tracking-[0.18em] text-paper-muted">
              SMA Negeri 1 Kraksaan · Jawa Timur
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Gorki-Inspired Mobile Sticky Bottom Thumb Bar */}
      {showMobileBottomBar && (
        <div
          aria-label="Navigasi cepat mobile"
          className="fixed bottom-3 inset-x-3 z-40 lg:hidden border border-stage-noir-line bg-stage-noir/95 backdrop-blur-md text-stage-noir-ink h-11 flex items-stretch divide-x divide-stage-noir-line"
        >
          <Link
            href={mobileContextAction.href}
            className="flex-1 min-w-0 px-3 inline-flex items-center justify-between gap-2 text-nano sm:text-micro font-medium uppercase tracking-[0.12em] text-stage-noir-ink hover:text-primary transition-colors"
          >
            <span className="truncate">{mobileContextAction.label}</span>
            <ArrowRight className="size-3.5 shrink-0" />
          </Link>
          <Link
            href="/orders"
            className="px-3 inline-flex items-center justify-center text-nano sm:text-micro font-medium uppercase tracking-[0.1em] text-stage-noir-muted hover:text-stage-noir-ink transition-colors whitespace-nowrap shrink-0"
          >
            Pesanan
          </Link>
          <Link
            href={ticketHref}
            className="px-3.5 sm:px-4 inline-flex items-center justify-center bg-paper text-paper-ink text-nano sm:text-micro font-semibold uppercase tracking-[0.12em] hover:bg-primary hover:text-primary-foreground transition-colors whitespace-nowrap shrink-0"
          >
            Tiket
          </Link>
        </div>
      )}
    </>
  );
}
