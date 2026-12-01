'use client';

import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface AdminDataColumn<T> {
  id: string;
  header: ReactNode;
  cell: (item: T, index: number) => ReactNode;
  headClassName?: string;
  cellClassName?: string;
}

export interface AdminDataTableProps<T> {
  data: T[];
  columns: readonly AdminDataColumn<T>[];
  keyExtractor: (item: T, index: number) => string;
  renderMobileCard: (item: T, index: number) => ReactNode;
  loading?: boolean;
  loadingText?: string;
  skeletonRows?: number;
  emptyState?: ReactNode;
  toolbar?: ReactNode;
  pagination?: ReactNode;
  tableClassName?: string;
  mobileContainerClassName?: string;
}

export function AdminDataTable<T>({
  data,
  columns,
  keyExtractor,
  renderMobileCard,
  loading = false,
  loadingText = 'Memuat data...',
  skeletonRows = 4,
  emptyState,
  toolbar,
  pagination,
  tableClassName,
  mobileContainerClassName,
}: AdminDataTableProps<T>) {
  if (loading && data.length === 0) {
    return (
      <div className="space-y-3 p-4 sm:p-5" role="status" aria-label={loadingText}>
        <p className="sr-only">{loadingText}</p>
        {Array.from({ length: skeletonRows }).map((_, idx) => (
          <div key={idx} className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-lg shrink-0" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3.5 w-2/5" />
              <Skeleton className="h-3 w-3/5" />
            </div>
            <Skeleton className="h-8 w-20 rounded-md shrink-0" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {toolbar && <div className="border-b border-border/70 p-3 sm:p-4">{toolbar}</div>}

      {data.length === 0 ? (
        emptyState ?? null
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <Table className={tableClassName}>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {columns.map((col) => (
                    <TableHead
                      key={col.id}
                      className={cn(
                        'text-micro uppercase tracking-wider',
                        col.headClassName,
                      )}
                    >
                      {col.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((item, idx) => (
                  <TableRow key={keyExtractor(item, idx)}>
                    {columns.map((col) => (
                      <TableCell key={col.id} className={col.cellClassName}>
                        {col.cell(item, idx)}
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className={cn('md:hidden divide-y', mobileContainerClassName)}>
            {data.map((item, idx) => (
              <div key={keyExtractor(item, idx)}>{renderMobileCard(item, idx)}</div>
            ))}
          </div>
        </>
      )}

      {pagination}
    </div>
  );
}
