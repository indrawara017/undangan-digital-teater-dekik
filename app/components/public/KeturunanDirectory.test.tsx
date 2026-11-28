import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { KeturunanDirectory } from './KeturunanDirectory';
import type { MemberItem } from '@/lib/types';

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    ...props
  }: { href: string; children?: ReactNode } & ComponentProps<'a'>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

const MOCK_MEMBERS_1_TO_16: MemberItem[] = Array.from({ length: 16 }, (_, idx) => {
  const generation = idx + 1;
  return {
    id: `member-${generation}`,
    name: `Seniman Generasi ${generation}`,
    generation,
    position: generation === 16 ? 'Ketua Umum' : 'Anggota',
    photo_url: `/avatar-${generation}.webp`,
  };
});

describe('KeturunanDirectory', () => {
  it('secara default menampilkan keturunan terbaru (16 dari 1-16) dengan bingkai foto 1:1', () => {
    render(<KeturunanDirectory members={MOCK_MEMBERS_1_TO_16} showPageLink />);

    expect(screen.getByRole('heading', { name: 'Keturunan 16' })).toBeInTheDocument();
    expect(screen.getByText('Seniman Generasi 16')).toBeInTheDocument();
    expect(screen.getByText('Ketua Umum')).toBeInTheDocument();
    expect(screen.queryByText('Seniman Generasi 1')).not.toBeInTheDocument();

    const latestButton = screen.getByRole('button', { name: /keturunan 16/i });
    expect(latestButton).toHaveAttribute('aria-pressed', 'true');

    const img = screen.getByAltText('Seniman Generasi 16');
    expect(img.parentElement).toHaveClass('aspect-square');
    expect(screen.getByRole('link', { name: /halaman keturunan/i })).toHaveAttribute(
      'href',
      '/keturunan'
    );
  });

  it('dapat berpindah ke keturunan lama (Keturunan 1) atau melihat semua angkatan', () => {
    render(<KeturunanDirectory members={MOCK_MEMBERS_1_TO_16} />);

    fireEvent.click(screen.getByRole('button', { name: /^keturunan 1\b/i }));
    expect(screen.getByRole('heading', { name: 'Keturunan 1' })).toBeInTheDocument();
    expect(screen.getByText('Seniman Generasi 1')).toBeInTheDocument();
    expect(screen.queryByText('Seniman Generasi 16')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /semua/i }));
    expect(screen.getByRole('heading', { name: 'Semua Keturunan' })).toBeInTheDocument();
    expect(screen.getByText('Seniman Generasi 16')).toBeInTheDocument();
    expect(screen.getByText('Seniman Generasi 1')).toBeInTheDocument();
  });
});
