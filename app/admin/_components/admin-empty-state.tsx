import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface AdminEmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function AdminEmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: AdminEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-xl border border-dashed bg-card/50 px-6 py-12 text-center',
        className
      )}
    >
      <div className="mb-3.5 flex size-12 items-center justify-center rounded-lg border bg-muted/60 text-muted-foreground">
        <Icon className="size-5" />
      </div>
      <h3 className="text-sm sm:text-base font-semibold tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-xs sm:text-sm text-muted-foreground leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button type="button" onClick={onAction} className="mt-5 cursor-pointer">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
