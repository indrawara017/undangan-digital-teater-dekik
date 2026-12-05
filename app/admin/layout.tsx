'use client';

import { useState, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import type { Session } from '@supabase/supabase-js';
import { usePathname, useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { submitTicketCheckIn } from '@/lib/checkin-client';
import { FullScreenLoader } from '@/app/components/Loader';
import { AppSidebar } from '@/components/app-sidebar';

const QRScannerModal = dynamic(
  () => import('@/app/components/QRScannerModal').then((m) => m.QRScannerModal),
  { ssr: false },
);
import { AdminBreadcrumbProvider } from '@/components/admin-breadcrumb-context';
import { SiteHeader } from '@/components/site-header';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';

function formatAdminUser(session: Session) {
  const email = session.user.email || 'admin@teaterdekik.local';
  const rawName = email.split('@')[0] || 'Admin';
  const name = rawName
    .split(/[._-]/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
  return {
    name: name || 'Admin Teater Dekik',
    email,
  };
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let active = true;

    const verifySession = async () => {
      try {
        const {
          data: { session: currentSession },
        } = await supabase.auth.getSession();
        if (!currentSession) {
          if (active) {
            setSession(null);
            setLoading(false);
          }
          return;
        }

        const {
          data: { user },
          error,
        } = await supabase.auth.getUser(currentSession.access_token);
        if (!active) return;

        if (error || !user) {
          await supabase.auth.signOut().catch(() => {});
          setSession(null);
        } else {
          setSession(currentSession);
        }
      } catch {
        if (active) setSession(null);
      } finally {
        if (active) setLoading(false);
      }
    };

    void verifySession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession);
      setLoading(false);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const refreshPendingCount = useCallback(async () => {
    try {
      const { count } = await supabase
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('payment_status', 'pending');
      if (typeof count === 'number') {
        setPendingOrdersCount(count);
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!session) return;
    let active = true;
    supabase
      .from('orders')
      .select('id', { count: 'exact', head: true })
      .eq('payment_status', 'pending')
      .then(({ count }) => {
        if (active && typeof count === 'number') {
          setPendingOrdersCount(count);
        }
      });

    const handleRefresh = () => {
      void refreshPendingCount();
    };
    window.addEventListener('admin:orders-updated', handleRefresh);
    return () => {
      active = false;
      window.removeEventListener('admin:orders-updated', handleRefresh);
    };
  }, [session, pathname, refreshPendingCount]);

  useEffect(() => {
    if (!loading && !session && !isLoggingOut) {
      router.replace('/login');
    }
  }, [loading, router, session, isLoggingOut]);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Sign out error:', e);
    }
    setSession(null);
    window.location.href = '/';
  };

  if (loading || isLoggingOut) {
    return (
      <FullScreenLoader
        text={
          isLoggingOut
            ? 'Keluar dari sistem...'
            : 'Mempersiapkan Akses Admin...'
        }
      />
    );
  }

  if (!session) {
    return <FullScreenLoader text="Mengarahkan ke halaman login..." />;
  }

  const adminUser = formatAdminUser(session);

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            '--sidebar-width': 'calc(var(--spacing) * 72)',
            '--header-height': 'calc(var(--spacing) * 12)',
          } as React.CSSProperties
        }
      >
        <AppSidebar
          variant="inset"
          user={adminUser}
          pendingOrdersCount={pendingOrdersCount}
          onLogout={handleLogout}
          onOpenScanner={() => setIsScannerOpen(true)}
        />
        <SidebarInset className="md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border/70">
          <AdminBreadcrumbProvider>
            <SiteHeader
              pendingOrdersCount={pendingOrdersCount}
              onOpenScanner={() => setIsScannerOpen(true)}
            />
            <div className="flex flex-1 flex-col">
              <div className="@container/main flex flex-1 flex-col gap-2 px-4 py-4 md:py-6 lg:px-6">
                {children}
              </div>
            </div>
          </AdminBreadcrumbProvider>
        </SidebarInset>
      </SidebarProvider>

      {isScannerOpen && (
        <QRScannerModal
          isOpen={isScannerOpen}
          onClose={() => setIsScannerOpen(false)}
          onCheckIn={async (scannedCode) => {
            const result = await submitTicketCheckIn(scannedCode);
            if (result.success) {
              window.dispatchEvent(new Event('admin:refresh-overview'));
            }
            return result;
          }}
        />
      )}
      <Toaster theme="dark" position="bottom-right" />
    </TooltipProvider>
  );
}
