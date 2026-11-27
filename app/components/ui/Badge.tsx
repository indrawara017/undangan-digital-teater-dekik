import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'amber' | 'success' | 'warning' | 'danger' | 'info' | 'outline';
}

const badgeVariants: Record<NonNullable<BadgeProps['variant']>, string> = {
  default: 'border-line bg-glass-hover text-content-secondary',
  amber: 'border-primary-border bg-primary-soft text-primary-content',
  success: 'border-success-border bg-success-soft text-success',
  warning: 'border-warning-border bg-warning-soft text-warning',
  danger: 'border-danger-border bg-danger-soft text-danger',
  info: 'border-info-border bg-info-soft text-info',
  outline: 'border-line bg-transparent text-content-muted',
};

function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border px-2.5 py-0.5 text-micro font-medium tracking-wide whitespace-nowrap',
        badgeVariants[variant],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
