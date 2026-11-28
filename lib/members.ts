export const RECOMMENDED_FORMAL_POSITIONS: readonly string[] = [
  'Ketua Umum',
  'Wakil Ketua',
  'Sekretaris',
  'Bendahara',
  'Koordinator Latihan',
  'Koordinator Artistik',
  'Humas & Dokumentasi',
  'Anggota',
];

export interface GenerationSortableMember {
  name: string;
  generation?: number | null;
}

export function parseGenerationInput(
  raw: string | number | null | undefined,
): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    if (!Number.isInteger(raw) || raw < 1) return null;
    return raw;
  }
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+$/.test(trimmed)) return null;
  const parsed = Number.parseInt(trimmed, 10);
  return Number.isSafeInteger(parsed) && parsed >= 1 ? parsed : null;
}

export function formatGenerationLabel(
  generation: number | null | undefined,
): string {
  if (typeof generation === 'number' && Number.isInteger(generation) && generation >= 1) {
    return `Keturunan ${generation}`;
  }
  return 'Keturunan Umum';
}

export function formatGenerationBadge(
  generation: number | null | undefined,
): string {
  if (typeof generation === 'number' && Number.isInteger(generation) && generation >= 1) {
    return `K-${generation}`;
  }
  return 'Umum';
}

export function getAvailableGenerations<T extends { generation?: number | null }>(
  members: readonly T[],
): number[] {
  const unique = new Set<number>();
  for (const member of members) {
    if (
      typeof member.generation === 'number' &&
      Number.isInteger(member.generation) &&
      member.generation >= 1
    ) {
      unique.add(member.generation);
    }
  }
  return Array.from(unique).sort((a, b) => b - a);
}

export function getLatestGeneration<T extends { generation?: number | null }>(
  members: readonly T[],
): number | null {
  const generations = getAvailableGenerations(members);
  return generations.length > 0 ? generations[0] : null;
}

export function getRecommendedGenerations<T extends { generation?: number | null }>(
  members: readonly T[],
  maxChips = 6,
): number[] {
  const existing = getAvailableGenerations(members);
  if (existing.length === 0) {
    return [1, 2, 3].slice(0, maxChips);
  }
  const latest = existing[0];
  const candidates = [latest, latest + 1, ...existing.slice(1)];
  const deduped: number[] = [];
  for (const gen of candidates) {
    if (!deduped.includes(gen)) {
      deduped.push(gen);
    }
    if (deduped.length >= maxChips) break;
  }
  return deduped;
}

export function filterMembersByGeneration<T extends { generation?: number | null }>(
  members: readonly T[],
  selectedGeneration: number | 'all' | 'unassigned',
): T[] {
  if (selectedGeneration === 'all') {
    return [...members];
  }
  if (selectedGeneration === 'unassigned') {
    return members.filter(
      (member) =>
        typeof member.generation !== 'number' ||
        !Number.isInteger(member.generation) ||
        member.generation < 1,
    );
  }
  return members.filter((member) => member.generation === selectedGeneration);
}

export function sortMembersByGenerationAndName<T extends GenerationSortableMember>(
  members: readonly T[],
  direction: 'desc' | 'asc' = 'desc',
): T[] {
  return [...members].sort((a, b) => {
    const genA =
      typeof a.generation === 'number' && Number.isInteger(a.generation) && a.generation >= 1
        ? a.generation
        : null;
    const genB =
      typeof b.generation === 'number' && Number.isInteger(b.generation) && b.generation >= 1
        ? b.generation
        : null;

    if (genA !== null && genB !== null && genA !== genB) {
      return direction === 'desc' ? genB - genA : genA - genB;
    }
    if (genA !== null && genB === null) return -1;
    if (genA === null && genB !== null) return 1;

    return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
  });
}
