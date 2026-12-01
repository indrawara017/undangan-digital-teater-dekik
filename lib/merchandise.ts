import type { MerchandiseVariant } from '@/lib/types';

export interface MerchandiseVariantGroup {
  name: string;
  options: string[];
  optionImages?: Record<string, string>;
}

export type MerchandiseSortMode = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export const DEFAULT_MERCH_CATEGORIES: readonly string[] = [
  'Kaos & Pakaian',
  'Totebag & Tas',
  'Buku & Naskah',
  'Aksesoris & Pin',
  'Paket Bundling',
  'Umum',
];

export const VARIANT_GROUP_PRESETS: Array<{
  name: string;
  placeholder: string;
  suggestions: string[];
}> = [
  {
    name: 'Warna',
    placeholder: 'Contoh: Hitam, Putih, Marun...',
    suggestions: ['Hitam', 'Putih', 'Marun', 'Navy', 'Krem', 'Abu-abu', 'Hijau', 'Coklat'],
  },
  {
    name: 'Ukuran',
    placeholder: 'Contoh: S, M, L, XL...',
    suggestions: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'All Size'],
  },
  {
    name: 'Model',
    placeholder: 'Contoh: Bulat, Kotak, Enamel...',
    suggestions: ['Reguler', 'Premium', 'Edisi Terbatas', 'Softcover', 'Hardcover'],
  },
];

const COLOR_SWATCH_MAP: Record<string, string> = {
  hitam: '#171717',
  black: '#171717',
  putih: '#fafafa',
  white: '#fafafa',
  merah: '#dc2626',
  red: '#dc2626',
  marun: '#7f1d1d',
  maroon: '#7f1d1d',
  biru: '#2563eb',
  blue: '#2563eb',
  navy: '#1e3a8a',
  dongker: '#1e3a8a',
  hijau: '#16a34a',
  green: '#16a34a',
  sage: '#6b8e78',
  olive: '#556b2f',
  kuning: '#eab308',
  yellow: '#eab308',
  emas: '#d4af37',
  gold: '#d4af37',
  krem: '#e7dcc8',
  cream: '#e7dcc8',
  beige: '#d6c7ae',
  coklat: '#78350f',
  cokelat: '#78350f',
  brown: '#78350f',
  abu: '#737373',
  'abu-abu': '#737373',
  gray: '#737373',
  grey: '#737373',
  silver: '#cbd5e1',
  perak: '#cbd5e1',
  ungu: '#7c3aed',
  purple: '#7c3aed',
  pink: '#ec4899',
  'merah muda': '#ec4899',
  oranye: '#ea580c',
  orange: '#ea580c',
};

export function getMerchandiseImages(
  imageUrls?: string[] | null,
  imageUrl?: string | null,
): string[] {
  const gallery = Array.isArray(imageUrls)
    ? imageUrls.map((image) => image?.trim()).filter((image): image is string => Boolean(image))
    : [];
  const primary = imageUrl?.trim();

  return primary
    ? [primary, ...gallery.filter((image) => image !== primary)]
    : gallery;
}

export function formatMerchandisePrice(value: number): string {
  const roundedValue = Math.round(Number.isFinite(value) ? value : 0);
  return `Rp${roundedValue.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
}

function uniqueNonEmptyStrings(items: unknown[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of items) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(trimmed);
  }
  return result;
}

/**
 * Menormalkan data varian produk (mendukung format array string lama maupun grup objek multi-atribut baru).
 */
export function normalizeMerchandiseVariants(
  raw: unknown,
  options?: { keepEmpty?: boolean },
): MerchandiseVariantGroup[] {
  if (!Array.isArray(raw)) return [];

  const groups: MerchandiseVariantGroup[] = [];
  const legacyStrings: string[] = [];

  for (const entry of raw) {
    if (typeof entry === 'string') {
      legacyStrings.push(entry);
      continue;
    }

    if (entry && typeof entry === 'object') {
      const candidate = entry as MerchandiseVariant;
      const groupName = (candidate.name || candidate.label || '').trim() || 'Varian';
      const parsedOptions = uniqueNonEmptyStrings(
        Array.isArray(candidate.options) ? candidate.options : [],
      );
      const optionImages: Record<string, string> = {};
      if (candidate.optionImages && typeof candidate.optionImages === 'object') {
        for (const opt of parsedOptions) {
          const matchedUrl = candidate.optionImages[opt];
          if (typeof matchedUrl === 'string' && matchedUrl.trim()) {
            optionImages[opt] = matchedUrl.trim();
          }
        }
      }
      if (parsedOptions.length > 0 || options?.keepEmpty) {
        groups.push({
          name: groupName,
          options: parsedOptions,
          ...(Object.keys(optionImages).length > 0 ? { optionImages } : {}),
        });
      }
    }
  }

  const normalizedLegacy = uniqueNonEmptyStrings(legacyStrings);
  if (normalizedLegacy.length > 0) {
    groups.unshift({ name: 'Varian', options: normalizedLegacy });
  }

  return groups;
}

/**
 * Menghasilkan ringkasan singkat grup varian untuk kartu katalog, misalnya "2 Warna · 4 Ukuran".
 */
export function formatVariantSummary(raw: unknown): string {
  const groups = normalizeMerchandiseVariants(raw);
  if (groups.length === 0) return '';
  return groups.map((group) => `${group.options.length} ${group.name}`).join(' · ');
}

/**
 * Menggabungkan kategori dinamis dari produk di database (dan opsional kategori bawaan) tanpa duplikasi.
 */
export function resolveMerchandiseCategories(
  products: Array<{ category?: string | null }>,
  options?: { includeDefaults?: boolean },
): string[] {
  const seen = new Set<string>();
  const categories: string[] = [];

  const pushUnique = (rawCategory?: string | null) => {
    const trimmed = rawCategory?.trim();
    if (!trimmed) return;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    categories.push(trimmed);
  };

  if (options?.includeDefaults) {
    for (const def of DEFAULT_MERCH_CATEGORIES) {
      pushUnique(def);
    }
  }

  for (const product of products) {
    pushUnique(product.category);
  }

  return categories;
}

/**
 * Mengambil saran opsi otomatis sesuai nama grup varian (Warna, Ukuran, Model).
 */
export function getSuggestionsForVariantGroup(groupName: string): string[] {
  const lower = groupName.trim().toLowerCase();
  const match = VARIANT_GROUP_PRESETS.find((preset) =>
    lower.includes(preset.name.toLowerCase()),
  );
  return match ? match.suggestions : [];
}

/**
 * Memetakan label warna Indonesia/Inggris menjadi kode warna hex untuk indikator swatch UI.
 */
export function resolveColorSwatch(label: string): string | null {
  const normalized = label.trim().toLowerCase();
  if (!normalized) return null;
  if (COLOR_SWATCH_MAP[normalized]) return COLOR_SWATCH_MAP[normalized];
  for (const [key, hex] of Object.entries(COLOR_SWATCH_MAP)) {
    if (normalized.includes(key)) return hex;
  }
  return null;
}

/**
 * Mengurutkan daftar produk sesuai mode tampilan (Produk Terbaik/Unggulan, Terbaru, atau Harga).
 */
export function sortMerchandiseProducts<
  T extends {
    is_featured?: boolean | null;
    sort_order?: number | null;
    price: number;
    created_at?: string | null;
  },
>(products: T[], mode: MerchandiseSortMode = 'featured'): T[] {
  const copy = [...products];
  if (mode === 'price-asc') {
    return copy.sort((a, b) => a.price - b.price);
  }
  if (mode === 'price-desc') {
    return copy.sort((a, b) => b.price - a.price);
  }
  if (mode === 'newest') {
    return copy.sort(
      (a, b) =>
        new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime(),
    );
  }
  return copy.sort((a, b) => {
    const featDiff = Number(Boolean(b.is_featured)) - Number(Boolean(a.is_featured));
    if (featDiff !== 0) return featDiff;
    const orderA = Number.isFinite(Number(a.sort_order)) ? Number(a.sort_order) : 0;
    const orderB = Number.isFinite(Number(b.sort_order)) ? Number(b.sort_order) : 0;
    if (orderA !== orderB) return orderA - orderB;
    return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
  });
}

/**
 * Menggabungkan galeri foto utama produk dengan foto unik yang ditautkan pada opsi varian.
 */
export function getMerchandiseGalleryImages(
  imageUrls?: string[] | null,
  imageUrl?: string | null,
  variantGroups?: MerchandiseVariantGroup[],
): string[] {
  const base = getMerchandiseImages(imageUrls, imageUrl);
  const seen = new Set(base);
  const merged = [...base];

  for (const group of variantGroups || []) {
    if (!group.optionImages) continue;
    for (const opt of group.options) {
      const url = group.optionImages[opt]?.trim();
      if (url && !seen.has(url)) {
        seen.add(url);
        merged.push(url);
      }
    }
  }

  return merged;
}

/**
 * Menentukan URL foto varian yang sesuai berdasarkan pilihan aktif (memprioritaskan grup yang baru diubah).
 */
export function resolveSelectedVariantImage(
  variantGroups: MerchandiseVariantGroup[],
  selectedOptions: Record<string, string>,
  changedGroupName?: string,
): string | null {
  if (changedGroupName) {
    const changedGroup = variantGroups.find((g) => g.name === changedGroupName);
    const chosen = changedGroup
      ? selectedOptions[changedGroup.name] || changedGroup.options[0]
      : undefined;
    const matched = chosen ? changedGroup?.optionImages?.[chosen]?.trim() : undefined;
    if (matched) return matched;
  }

  for (const group of variantGroups) {
    const chosen = selectedOptions[group.name] || group.options[0];
    const matched = chosen ? group.optionImages?.[chosen]?.trim() : undefined;
    if (matched) return matched;
  }

  return null;
}
