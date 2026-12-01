'use client';

import type { ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

export interface AdminFormModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  onSubmit?: (e: React.FormEvent) => void;
  submitLabel?: string;
  savingLabel?: string;
  cancelLabel?: string;
  saving?: boolean;
  submitDisabled?: boolean;
  contentClassName?: string;
  bodyClassName?: string;
  footer?: ReactNode;
  children: ReactNode;
}

export function AdminFormModal({
  open,
  onClose,
  title,
  description,
  onSubmit,
  submitLabel = 'Simpan',
  savingLabel = 'Menyimpan...',
  cancelLabel = 'Batal',
  saving = false,
  submitDisabled = false,
  contentClassName,
  bodyClassName,
  footer,
  children,
}: AdminFormModalProps) {
  const defaultFooter = (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        onClick={onClose}
        disabled={saving}
        className="cursor-pointer"
      >
        {cancelLabel}
      </Button>
      <Button
        type="submit"
        disabled={saving || submitDisabled}
        className="cursor-pointer"
      >
        {saving && <Loader2 className="animate-spin" />}
        <span>{saving ? savingLabel : submitLabel}</span>
      </Button>
    </DialogFooter>
  );

  const inner = (
    <>
      <DialogBody className={cn('space-y-4', bodyClassName)}>{children}</DialogBody>
      {footer !== undefined ? footer : defaultFooter}
    </>
  );

  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && !saving && onClose()}>
      <DialogContent showCloseButton={false} className={cn('sm:max-w-md', contentClassName)}>
        <DialogHeader centered>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>

        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {inner}
          </form>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{inner}</div>
        )}
      </DialogContent>
    </Dialog>
  );
}
