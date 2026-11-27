import * as React from 'react';
import { cn } from '@/lib/utils';
import { Slot } from '@radix-ui/react-slot';

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  asChild?: boolean;
  variant?: 'default' | 'primary' | 'outline' | 'ghost' | 'danger' | 'glass';
  size?: 'sm' | 'md' | 'lg' | 'icon';
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'md', asChild = false, ...props }, ref) => {
    const Comp: React.ElementType = asChild ? Slot : 'button';

    const baseStyles =
      'inline-flex items-center justify-center gap-2 font-medium transition-all duration-200 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:pointer-events-none disabled:opacity-50 cursor-pointer select-none whitespace-nowrap';

    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      default:
        'bg-inverse text-inverse-foreground hover:bg-inverse-hover shadow-control',
      primary:
        'bg-primary text-primary-foreground hover:bg-primary-strong font-semibold shadow-primary',
      outline:
        'border border-line bg-glass-subtle backdrop-blur-md text-content hover:bg-glass-hover hover:border-line-strong',
      glass:
        'border border-line bg-surface-raised/65 backdrop-blur-xl text-content hover:bg-surface-raised shadow-glass',
      ghost:
        'bg-transparent text-content-muted hover:bg-glass-hover hover:text-content',
      danger:
        'border border-danger-border bg-danger-soft text-danger hover:bg-danger-solid/20 hover:border-danger/50',
    };

    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 rounded-compact text-xs tracking-wide',
      md: 'h-10 px-4 py-2 rounded-control text-sm',
      lg: 'h-11 px-6 rounded-control text-sm tracking-wide',
      icon: 'h-9 w-9 rounded-control p-0',
    };

    return (
      <Comp
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button };
