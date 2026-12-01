'use client';

import type { ComponentType } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  XCircle,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

export type OrderStatusType = 'pending' | 'paid' | 'rejected' | 'expired';
export type ScannerStatusType = 'success' | 'warning' | 'error';
export type AppStatus = OrderStatusType | ScannerStatusType;

export interface StatusConfig {
  label: string;
  icon: ComponentType<{ className?: string }>;
  badgeClass: string;
  surfaceClass: string;
  textClass: string;
}

const STATUS_MAP: Record<AppStatus, StatusConfig> = {
  pending: {
    label: 'Menunggu',
    icon: Clock,
    badgeClass: 'border-warning-border bg-warning-soft text-warning',
    surfaceClass: 'bg-warning-soft border-warning-border',
    textClass: 'text-warning',
  },
  paid: {
    label: 'Lunas',
    icon: CheckCircle2,
    badgeClass: 'border-success-border bg-success-soft text-success',
    surfaceClass: 'bg-success-soft border-success-border',
    textClass: 'text-success',
  },
  rejected: {
    label: 'Ditolak',
    icon: XCircle,
    badgeClass: 'border-danger-border bg-danger-soft text-danger',
    surfaceClass: 'bg-danger-soft border-danger-border',
    textClass: 'text-danger',
  },
  expired: {
    label: 'Kedaluwarsa',
    icon: AlertCircle,
    badgeClass: 'border-neutral-border bg-neutral-soft text-neutral',
    surfaceClass: 'bg-neutral-soft border-neutral-border',
    textClass: 'text-neutral',
  },
  success: {
    label: 'Valid',
    icon: CheckCircle2,
    badgeClass: 'border-success-border bg-success-soft text-success',
    surfaceClass: 'bg-success-soft border-success-border',
    textClass: 'text-success',
  },
  warning: {
    label: 'Perhatian',
    icon: AlertTriangle,
    badgeClass: 'border-warning-border bg-warning-soft text-warning',
    surfaceClass: 'bg-warning-soft border-warning-border',
    textClass: 'text-warning',
  },
  error: {
    label: 'Ditolak',
    icon: XCircle,
    badgeClass: 'border-danger-border bg-danger-soft text-danger',
    surfaceClass: 'bg-danger-soft border-danger-border',
    textClass: 'text-danger',
  },
};

export function normalizeAppStatus(status?: string | null): AppStatus {
  if (status && status in STATUS_MAP) {
    return status as AppStatus;
  }
  return 'expired';
}

export function getStatusConfig(status?: string | null): StatusConfig {
  return STATUS_MAP[normalizeAppStatus(status)];
}

export interface StatusBadgeProps {
  status?: string | null;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const config = getStatusConfig(status);
  const Icon = config.icon;

  return (
    <Badge
      variant="outline"
      data-status={normalizeAppStatus(status)}
      className={cn('gap-1.5 font-medium', config.badgeClass, className)}
    >
      <Icon className="size-3.5 shrink-0" />
      <span>{label ?? config.label}</span>
    </Badge>
  );
}
