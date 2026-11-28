'use client';

import { Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

interface AdminSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  clearLabel?: string;
  className?: string;
}

/**
 * Input pencarian minimalis dengan tombol reset cepat untuk toolbar halaman admin.
 */
export function AdminSearchInput({
  value,
  onChange,
  placeholder = 'Cari data...',
  ariaLabel,
  clearLabel = 'Hapus pencarian',
  className,
}: AdminSearchInputProps) {
  return (
    <div className={cn('relative flex-1 min-w-0', className)}>
      <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
      <Input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label={ariaLabel || placeholder}
        className="pl-9 pr-9"
      />
      {value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={() => onChange('')}
          aria-label={clearLabel}
          title={clearLabel}
          className="absolute right-1.5 top-1/2 -translate-y-1/2 text-muted-foreground cursor-pointer"
        >
          <X />
        </Button>
      )}
    </div>
  );
}
