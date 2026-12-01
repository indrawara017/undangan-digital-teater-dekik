import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface PageContainerProps {
  children: ReactNode;
  size?: 'narrow' | 'default' | 'wide';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<PageContainerProps['size']>, string> = {
  narrow: 'max-w-2xl',
  default: 'max-w-6xl',
  wide: 'max-w-7xl',
};

export function PageContainer({
  children,
  size = 'default',
  className,
}: PageContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full min-w-0 px-4 sm:px-6 lg:px-8',
        SIZE_CLASSES[size],
        className,
      )}
    >
      {children}
    </div>
  );
}
