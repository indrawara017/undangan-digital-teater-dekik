'use client';

import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectProps {
  value: string;
  onChange: (val: string) => void;
  options: Option[];
  placeholder?: string;
  className?: string;
  icon?: React.ReactNode;
}

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Pilih...',
  className = '',
  icon,
}: CustomSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  return (
    <div className={cn('relative w-full', className)} ref={dropdownRef}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        onClick={() => setIsOpen((prev) => !prev)}
        className="mac-control-surface flex h-10 w-full items-center justify-between rounded-control px-3.5 py-2 text-sm text-content shadow-control transition-all duration-200 hover:bg-glass-hover hover:border-line-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/45 cursor-pointer"
      >
        <div className="flex items-center gap-2 flex-1 min-w-0 mr-2">
          {icon && <span className="text-content-muted shrink-0">{icon}</span>}
          <span className="truncate text-left font-medium w-full">
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          className={cn(
            'h-4 w-4 text-content-muted shrink-0 transition-transform duration-200',
            isOpen && 'rotate-180 text-primary-content'
          )}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          className="mac-glass-elevated absolute z-50 mt-1.5 max-h-60 w-full overflow-auto rounded-control py-1.5 text-sm animate-in fade-in slide-in-from-top-1 duration-150"
        >
          {options.length === 0 ? (
            <div className="px-4 py-2.5 text-content-subtle text-center text-xs">
              Tidak ada pilihan
            </div>
          ) : (
            options.map((opt) => {
              const isSelected = value === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value);
                    setIsOpen(false);
                  }}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 text-left px-3 py-2 text-xs sm:text-sm transition-colors cursor-pointer',
                    isSelected
                      ? 'bg-primary-soft text-primary-content font-medium'
                      : 'text-content-secondary hover:bg-glass-hover hover:text-content'
                  )}
                >
                  <span className="truncate">{opt.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-primary-content" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
