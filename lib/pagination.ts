import { PAGINATION_LIMITS } from '@/lib/config/limits';

export function getPaginationRange(
  page: number,
  pageSize: number = PAGINATION_LIMITS.adminPageSize,
): { from: number; to: number } {
  const safePage = Math.max(1, Math.floor(page));
  const safeSize = Math.max(1, Math.floor(pageSize));
  const from = (safePage - 1) * safeSize;
  return { from, to: from + safeSize - 1 };
}

export function getTotalPages(
  totalCount: number,
  pageSize: number = PAGINATION_LIMITS.adminPageSize,
): number {
  const safeTotal = Math.max(0, totalCount);
  const safeSize = Math.max(1, Math.floor(pageSize));
  return Math.max(1, Math.ceil(safeTotal / safeSize));
}

export function applyQueryRange<T>(
  query: T,
  page: number,
  pageSize: number = PAGINATION_LIMITS.adminPageSize,
): T {
  const { from, to } = getPaginationRange(page, pageSize);
  if (query && typeof (query as { range?: unknown }).range === 'function') {
    return (query as unknown as { range: (start: number, end: number) => T }).range(from, to);
  }
  return query;
}
