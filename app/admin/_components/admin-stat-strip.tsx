import type * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface AdminStatItem {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
}

interface AdminStatStripProps {
  items: AdminStatItem[];
  ariaLabel?: string;
  className?: string;
}

/**
 * Deretan statistik ringkas dan minimalis di bagian atas halaman admin.
 */
export function AdminStatStrip({
  items,
  ariaLabel = 'Statistik Ringkas',
  className,
}: AdminStatStripProps) {
  const gridColsClass =
    items.length === 2
      ? 'grid-cols-2'
      : items.length >= 4
      ? 'grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-3';

  return (
    <section
      aria-label={ariaLabel}
      className={cn('grid gap-2.5 sm:gap-4', gridColsClass, className)}
    >
      {items.map(({ label, value, icon: Icon }) => (
        <div
          key={label}
          className="rounded-xl border bg-card px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col gap-1 min-w-0"
        >
          <div className="flex items-center justify-between gap-2 text-muted-foreground">
            <span className="text-[11px] sm:text-xs font-medium truncate">
              {label}
            </span>
            {Icon && <Icon className="hidden sm:block size-3.5 shrink-0 opacity-70" />}
          </div>
          <span className="text-lg sm:text-2xl font-semibold tracking-tight tabular-nums text-foreground truncate">
            {value}
          </span>
        </div>
      ))}
    </section>
  );
}
