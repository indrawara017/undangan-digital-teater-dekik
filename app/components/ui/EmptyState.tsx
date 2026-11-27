import * as React from 'react';
import { LucideIcon } from 'lucide-react';
import { Button } from './Button';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondaryAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondaryAction,
  className,
}: EmptyStateProps) {
  return (
    <div
      role="status"
      className={cn(
        'mac-glass-subtle flex flex-col items-center justify-center text-center px-6 py-12 sm:py-16 rounded-panel border border-dashed border-line-strong',
        className
      )}
    >
      <div className="h-12 w-12 rounded-panel border border-line bg-glass-hover flex items-center justify-center text-content-muted mb-4 shadow-control">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold text-content tracking-tight">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-xs sm:text-sm text-content-muted leading-relaxed">
        {description}
      </p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {actionLabel && onAction && (
            <Button variant="primary" size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryLabel && onSecondaryAction && (
            <Button variant="outline" size="sm" onClick={onSecondaryAction}>
              {secondaryLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
