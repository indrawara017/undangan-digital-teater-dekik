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
});
