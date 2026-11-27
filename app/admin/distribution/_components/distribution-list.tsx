'use client';

import { Link2, MessageCircle, CheckCircle2, Send } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminEmptyState } from '@/app/admin/_components';
import type { GuestItem } from '@/lib/types';

interface DistributionListProps {
  displayedGuests: GuestItem[];
  invitedGuestIds: string[];
  loading?: boolean;
  onCopyLink: (guest: GuestItem) => void;
  onSendWA: (guest: GuestItem) => void;
}

export function DistributionList({
  displayedGuests,
  invitedGuestIds,
  loading = false,
  onCopyLink,
  onSendWA,
}: DistributionListProps) {
  if (loading && displayedGuests.length === 0) {
    return (
      <p className="p-8 text-xs text-muted-foreground text-center">
        Memuat daftar tamu...
      </p>
    );
  }

  if (displayedGuests.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={Send}
          title="Belum Ada Data Tamu"
          description="Tidak ada tamu yang sesuai dengan filter kategori, status pengiriman, atau kata kunci pencarian."
        />
      </div>
    );
  }

  return (
    <div className="max-h-[600px] overflow-y-auto divide-y">
      {displayedGuests.map((g) => {
        const isInvited = invitedGuestIds.includes(g.id);
        return (
          <div
            key={g.id}
            className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:px-6 hover:bg-muted/25 transition-colors gap-3.5"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <p
                  className={`font-semibold text-sm ${
                    isInvited ? 'text-foreground' : 'text-muted-foreground'
                  }`}
                >
                  {g.name}
                </p>
                <Badge
                  variant="outline"
                  className={
                    g.category === 'Teater'
                      ? 'border-primary-border bg-primary-soft text-primary-content'
                      : 'border-info-border bg-info-soft text-info'
                  }
                >
                  {g.category || 'Umum'}
                </Badge>
                {isInvited && (
                  <Badge variant="outline" className="border-success-border bg-success-soft text-success">
                    <CheckCircle2 />
                    <span>Terkirim</span>
                  </Badge>
                )}
              </div>
              {g.whatsapp && (
                <p className="text-xs text-muted-foreground mt-1 font-mono tabular-nums">
                  WA: {g.whatsapp}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={() => onCopyLink(g)}
                className="flex-1 sm:flex-initial cursor-pointer"
              >
                <Link2 />
                <span>Salin Link</span>
              </Button>
              {g.whatsapp && (
                <Button
                  size="sm"
                  onClick={() => onSendWA(g)}
                  className="flex-1 sm:flex-initial cursor-pointer"
                >
                  <MessageCircle />
                  <span>Kirim WA</span>
                </Button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
