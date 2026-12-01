import { describe, expect, it } from 'vitest';
import {
  formatVariantSummary,
  getMerchandiseGalleryImages,
  normalizeMerchandiseVariants,
  resolveColorSwatch,
  resolveMerchandiseCategories,
  resolveSelectedVariantImage,
  sortMerchandiseProducts,
} from './merchandise';

describe('merchandise helpers', () => {
  it('menormalkan varian format lama string[] dan format grup objek secara kompatibel', () => {
    expect(normalizeMerchandiseVariants(['S', 'M', 'L', 'm'])).toEqual([
      { name: 'Varian', options: ['S', 'M', 'L'] },
    ]);

    expect(
      normalizeMerchandiseVariants([
        { name: 'Warna', options: ['Hitam', 'Putih', 'hitam'] },
        { label: 'Ukuran', options: ['M', 'L'] },
        { name: 'Kosong', options: [] },
      ]),
    ).toEqual([
      { name: 'Warna', options: ['Hitam', 'Putih'] },
      { name: 'Ukuran', options: ['M', 'L'] },
    ]);
  });

  it('menghasilkan ringkasan varian singkat yang mudah dibaca', () => {
    expect(
      formatVariantSummary([
        { name: 'Warna', options: ['Hitam', 'Marun'] },
        { name: 'Ukuran', options: ['S', 'M', 'L', 'XL'] },
      ]),
    ).toBe('2 Warna · 4 Ukuran');
    expect(formatVariantSummary([])).toBe('');
  });

  it('menggabungkan kategori kustom dari produk tanpa duplikasi', () => {
    const products = [
      { category: 'Stiker & Zine' },
      { category: 'Kaos & Pakaian' },
      { category: 'stiker & zine' },
    ];

    expect(resolveMerchandiseCategories(products)).toEqual([
      'Stiker & Zine',
      'Kaos & Pakaian',
    ]);

    const withDefaults = resolveMerchandiseCategories(products, { includeDefaults: true });
    expect(withDefaults).toContain('Kaos & Pakaian');
    expect(withDefaults).toContain('Stiker & Zine');
    expect(withDefaults.filter((c) => c.toLowerCase() === 'kaos & pakaian')).toHaveLength(1);
  });

  it('memetakan swatch warna umum dan mengurutkan produk terbaik terlebih dahulu', () => {
    expect(resolveColorSwatch('Hitam')).toBe('#171717');
    expect(resolveColorSwatch('Navy')).toBe('#1e3a8a');
    expect(resolveColorSwatch('Polos')).toBeNull();

    const sorted = sortMerchandiseProducts(
      [
        { id: '1', price: 50000, is_featured: false, sort_order: 1 },
        { id: '2', price: 90000, is_featured: true, sort_order: 5 },
        { id: '3', price: 70000, is_featured: true, sort_order: 1 },
      ],
      'featured',
    );
    expect(sorted.map((p) => p.id)).toEqual(['3', '2', '1']);
  });

  it('menjaga optionImages valid, menggabungkan galeri unik, dan memilih foto varian aktif', () => {
    const groups = normalizeMerchandiseVariants([
      {
        name: 'Warna',
        options: ['Hitam', 'Putih'],
        optionImages: {
          Hitam: 'https://cdn.example.com/hitam.jpg',
          Putih: 'https://cdn.example.com/putih.jpg',
          Hilang: 'https://cdn.example.com/orphaned.jpg',
        },
      },
    ]);

    expect(groups[0].optionImages).toEqual({
      Hitam: 'https://cdn.example.com/hitam.jpg',
      Putih: 'https://cdn.example.com/putih.jpg',
    });

    const merged = getMerchandiseGalleryImages(
      ['https://cdn.example.com/hitam.jpg'],
      null,
      groups,
    );
    expect(merged).toEqual([
      'https://cdn.example.com/hitam.jpg',
      'https://cdn.example.com/putih.jpg',
    ]);

    expect(resolveSelectedVariantImage(groups, { Warna: 'Putih' }, 'Warna')).toBe(
      'https://cdn.example.com/putih.jpg',
    );
  });
});
