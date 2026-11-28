import { describe, expect, it } from 'vitest';
import {
  filterMembersByGeneration,
  formatGenerationBadge,
  formatGenerationLabel,
  getAvailableGenerations,
  getLatestGeneration,
  getRecommendedGenerations,
  parseGenerationInput,
  sortMembersByGenerationAndName,
} from '@/lib/members';
import { computeSquareCropRect } from '@/lib/image-crop';

describe('lib/members generation & formal structure helpers', () => {
  it('parses valid positive integer generations and rejects invalid inputs', () => {
    expect(parseGenerationInput(16)).toBe(16);
    expect(parseGenerationInput('16')).toBe(16);
    expect(parseGenerationInput(' 1 ')).toBe(1);
    expect(parseGenerationInput('0')).toBeNull();
    expect(parseGenerationInput(-2)).toBeNull();
    expect(parseGenerationInput('16.5')).toBeNull();
    expect(parseGenerationInput('')).toBeNull();
    expect(parseGenerationInput(null)).toBeNull();
  });

  it('derives descending generations and defaults latest generation cleanly for 1-16', () => {
    const members = Array.from({ length: 16 }, (_, idx) => ({
      id: `m-${idx + 1}`,
      name: `Anggota ${idx + 1}`,
      generation: idx + 1,
      position: 'Anggota',
    }));

    const available = getAvailableGenerations(members);
    expect(available[0]).toBe(16);
    expect(available[available.length - 1]).toBe(1);
    expect(available).toHaveLength(16);
    expect(getLatestGeneration(members)).toBe(16);

    const recommended = getRecommendedGenerations(members, 5);
    expect(recommended).toEqual([16, 17, 15, 14, 13]);
  });

  it('provides starter recommendations when no member data exists yet', () => {
    expect(getLatestGeneration([])).toBeNull();
    expect(getRecommendedGenerations([])).toEqual([1, 2, 3]);
  });

  it('formats generation labels, filters cohorts, and sorts numeric generations before alphabetical tie-breaks', () => {
    const sample = [
      { name: 'Zara', generation: 9 },
      { name: 'Bima', generation: 16 },
      { name: 'Adi', generation: 16 },
      { name: 'Tanpa Gen', generation: null },
    ];

    expect(formatGenerationLabel(16)).toBe('Keturunan 16');
    expect(formatGenerationLabel(null)).toBe('Keturunan Umum');
    expect(formatGenerationBadge(16)).toBe('K-16');
    expect(formatGenerationBadge(undefined)).toBe('Umum');

    expect(filterMembersByGeneration(sample, 16).map((m) => m.name)).toEqual([
      'Bima',
      'Adi',
    ]);
    expect(filterMembersByGeneration(sample, 'unassigned').map((m) => m.name)).toEqual([
      'Tanpa Gen',
    ]);

    expect(sortMembersByGenerationAndName(sample, 'desc').map((m) => m.name)).toEqual([
      'Adi',
      'Bima',
      'Zara',
      'Tanpa Gen',
    ]);
    expect(sortMembersByGenerationAndName(sample, 'asc').map((m) => m.name)).toEqual([
      'Zara',
      'Adi',
      'Bima',
      'Tanpa Gen',
    ]);
  });
});

describe('lib/image-crop computeSquareCropRect (1:1 aspect geometry)', () => {
  it('centers landscape images into 1:1 crop unless start/end focus is chosen', () => {
    expect(computeSquareCropRect(1600, 800, 'center')).toEqual({
      sx: 400,
      sy: 0,
      size: 800,
    });
    expect(computeSquareCropRect(1600, 800, 'start')).toEqual({
      sx: 0,
      sy: 0,
      size: 800,
    });
    expect(computeSquareCropRect(1600, 800, 'end')).toEqual({
      sx: 800,
      sy: 0,
      size: 800,
    });
  });

  it('preserves top headroom on portrait images when focus is start', () => {
    expect(computeSquareCropRect(800, 1200, 'start')).toEqual({
      sx: 0,
      sy: 0,
      size: 800,
    });
    expect(computeSquareCropRect(800, 1200, 'center')).toEqual({
      sx: 0,
      sy: 200,
      size: 800,
    });
    expect(computeSquareCropRect(500, 500, 'center')).toEqual({
      sx: 0,
      sy: 0,
      size: 500,
    });
  });
});
