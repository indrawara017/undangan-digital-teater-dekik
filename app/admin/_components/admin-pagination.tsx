'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PAGINATION_LIMITS } from '@/lib/config/limits';
import { getTotalPages } from '@/lib/pagination';

interface AdminPaginationProps {
  page: number;
  pageSize?: number;
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
  loading?: boolean;
}

export function AdminPagination({
  page,
  pageSize = PAGINATION_LIMITS.adminPageSize,
  totalCount,
  onPageChange,
  itemLabel = 'data',
  loading = false,
}: AdminPaginationProps) {
  const totalPages = getTotalPages(totalCount, pageSize);
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = totalCount === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const end = Math.min(totalCount, safePage * pageSize);

  if (totalCount === 0) {
    return null;
  }

  return (
    <nav
      aria-label={`Paginasi ${itemLabel}`}
      className="flex flex-col gap-3 border-t border-border/70 bg-card/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-xs text-muted-foreground tabular-nums">
        Menampilkan <span className="font-semibold text-foreground">{start}–{end}</span> dari{' '}
        <span className="font-semibold text-foreground">{totalCount}</span> {itemLabel}
      </p>

      <div className="flex items-center justify-between gap-2 sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-9 gap-1 px-3"
          disabled={loading || safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
        >
          <ChevronLeft className="size-4" />
          Sebelumnya
        </Button>

        <span className="px-2 text-xs font-medium text-muted-foreground tabular-nums">
          Hal. {safePage} / {totalPages}
        </span>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-9 gap-1 px-3"
          disabled={loading || safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
        >
          Berikutnya
          <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
