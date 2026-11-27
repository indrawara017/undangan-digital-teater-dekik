import { describe, expect, it } from 'vitest';
import { getEventSlug, slugifyText } from './assets';

describe('slugifyText and getEventSlug', () => {
  it('slugifies plain event titles consistently', () => {
    expect(slugifyText('Lakon Senja — Teater Dekik!')).toBe('lakon-senja-teater-dekik');
  });

  it('prefers persistent event.slug even after title is edited', () => {
    expect(
      getEventSlug({
        slug: 'lakon-lama',
        title: 'Lakon Baru Edisi Revisi',
      })
    ).toBe('lakon-lama');
  });

  it('falls back to slugified title when event.slug is empty or null', () => {
    expect(getEventSlug({ slug: null, title: 'Malam Puisi' })).toBe('malam-puisi');
    expect(getEventSlug('Pentas Tunggal')).toBe('pentas-tunggal');
  });
});
