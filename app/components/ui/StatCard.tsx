import * as React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatCardProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  hint?: string;
  tone?: 'default' | 'amber' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

const toneStyles: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-content-secondary bg-glass-hover border-line',
  amber: 'text-primary-content bg-primary-soft border-primary-border',
  success: 'text-success bg-success-soft border-success-border',
  warning: 'text-warning bg-warning-soft border-warning-border',
  danger: 'text-danger bg-danger-soft border-danger-border',
  info: 'text-info bg-info-soft border-info-border',
};

export function StatCard({
  label,
  value,
  icon: Icon,
  hint,
  tone = 'default',
  className,
}: StatCardProps) {
  return (
    <div
      className={cn(
        'mac-glass rounded-panel p-3.5 sm:p-4 transition-colors hover:border-line-strong',
        className
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro font-medium uppercase tracking-wider text-content-muted truncate">
          {label}
        </span>
        {Icon && (
          <span
            className={cn(
              'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-compact border',
              toneStyles[tone]
            )}
          >
            <Icon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-baseline justify-between gap-2">
        <div className="text-xl sm:text-2xl font-semibold tracking-tight text-content tabular-nums">
          {value}
        </div>
        {hint && <span className="text-micro text-content-subtle truncate">{hint}</span>}
      </div>
    </div>
  );
}
