import { describe, expect, it, vi } from 'vitest';
import { applyQueryRange, getPaginationRange, getTotalPages } from './pagination';
import { PAGINATION_LIMITS } from '@/lib/config/limits';

describe('pagination helpers', () => {
  it('menghitung rentang indeks 0-based untuk 25 baris per halaman', () => {
    expect(PAGINATION_LIMITS.adminPageSize).toBe(25);
    expect(getPaginationRange(1)).toEqual({ from: 0, to: 24 });
    expect(getPaginationRange(2)).toEqual({ from: 25, to: 49 });
    expect(getPaginationRange(0, 25)).toEqual({ from: 0, to: 24 });
  });

  it('menghitung total halaman dengan batas minimal 1', () => {
    expect(getTotalPages(0, 25)).toBe(1);
    expect(getTotalPages(25, 25)).toBe(1);
    expect(getTotalPages(26, 25)).toBe(2);
    expect(getTotalPages(75, 25)).toBe(3);
  });

  it('memanggil query.range(from, to) bila tersedia dan aman pada mock tanpa range', () => {
    const rangeSpy = vi.fn().mockReturnValue('ranged-query');
    const mockBuilder = { range: rangeSpy };

    expect(applyQueryRange(mockBuilder, 2, 25)).toBe('ranged-query');
    expect(rangeSpy).toHaveBeenCalledWith(25, 49);

    const plainPromise = Promise.resolve({ data: [] });
    expect(applyQueryRange(plainPromise, 1, 25)).toBe(plainPromise);
  });
});
