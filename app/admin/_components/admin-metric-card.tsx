import * as React from 'react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface AdminMetricCardProps {
  label: string;
  value: React.ReactNode;
  icon?: LucideIcon;
  hint?: string;
  badgeText?: string;
  tone?: 'default' | 'primary' | 'success' | 'warning' | 'danger' | 'info';
  className?: string;
}

const badgeToneClass: Record<NonNullable<AdminMetricCardProps['tone']>, string> = {
  default: 'border-border text-muted-foreground',
  primary: 'border-primary-border bg-primary-soft text-primary-content',
  success: 'border-success-border bg-success-soft text-success',
  warning: 'border-warning-border bg-warning-soft text-warning',
  danger: 'border-danger-border bg-danger-soft text-danger',
  info: 'border-info-border bg-info-soft text-info',
};

export function AdminMetricCard({
  label,
  value,
  icon: Icon,
  hint,
  badgeText,
  tone = 'default',
  className,
}: AdminMetricCardProps) {
  return (
    <Card className={cn('@container/card', className)}>
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tabular-nums @[250px]/card:text-3xl">
          {value}
        </CardTitle>
        {(Icon || badgeText) && (
          <CardAction>
            <Badge variant="outline" className={badgeToneClass[tone]}>
              {Icon && <Icon />}
              {badgeText && <span>{badgeText}</span>}
            </Badge>
          </CardAction>
        )}
      </CardHeader>
      {hint && (
        <CardFooter className="text-xs text-muted-foreground">
          {hint}
        </CardFooter>
      )}
    </Card>
  );
}
