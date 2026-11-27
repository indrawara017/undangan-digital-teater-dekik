import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import React, { type ComponentProps, type ReactNode } from 'react';
import '@testing-library/jest-dom';
import { PublicFooterContent } from './PublicFooter';
import { DEFAULT_CONFIG } from '@/lib/config';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children?: ReactNode } & ComponentProps<'a'>) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe('PublicFooterContent', () => {
  it('renders TikTok link when config.tiktok is set and omits it when empty', () => {
    const { rerender } = render(
      <PublicFooterContent config={{ ...DEFAULT_CONFIG, tiktok: '' }} />
    );

    expect(screen.queryByRole('link', { name: /tiktok/i })).not.toBeInTheDocument();

    rerender(
      <PublicFooterContent config={{ ...DEFAULT_CONFIG, tiktok: '@teaterdekik' }} />
    );

    expect(screen.getByRole('link', { name: /tiktok/i })).toHaveAttribute(
      'href',
      'https://tiktok.com/@teaterdekik'
    );
  });

  it('merender logo tanpa border di sebelah kiri wordmark pada mobile dan di kanan pada desktop', () => {
    render(<PublicFooterContent config={DEFAULT_CONFIG} />);

    const logo = screen.getByRole('img', { name: /logo teater dekik/i });
    expect(logo).toBeInTheDocument();
    expect(logo).toHaveClass('border-0', 'ring-0');
    expect(logo).not.toHaveClass('border', 'ring-1', 'ring-stage-noir-line');

    const brandWrapper = logo.parentElement;
    expect(brandWrapper).toHaveClass('flex', 'flex-row', 'md:flex-row-reverse');
  });
});
