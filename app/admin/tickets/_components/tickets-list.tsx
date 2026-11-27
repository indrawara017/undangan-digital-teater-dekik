'use client';

import { Edit2, Trash2, Ticket, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AdminEmptyState } from '@/app/admin/_components';
import type { TicketTierForm } from './tickets-modal';

interface TicketsListProps {
  tiers: TicketTierForm[];
  loading: boolean;
  onEdit: (tier: TicketTierForm) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}

function formatPrice(price: number) {
  if (!price || price === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(price);
}

export function TicketsList({
  tiers,
  loading,
  onEdit,
  onDelete,
  onAdd,
}: TicketsListProps) {
  if (loading) {
    return (
      <p className="p-8 text-xs text-muted-foreground text-center">
        Memuat kategori tiket...
      </p>
    );
  }

  if (tiers.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={Ticket}
          title="Belum Ada Kategori Tiket"
          description="Pementasan ini belum memiliki kategori tiket. Buat tiket seperti Presale, Reguler, atau VIP untuk memulai penjualan."
          actionLabel="Buat Kategori Pertama"
          onAction={onAdd}
        />
      </div>
    );
  }

  return (
    <div className="divide-y">
      {tiers.map((tier) => {
        const sold = tier.quota - tier.available_quota;
        const percentSold = tier.quota > 0 ? Math.round((sold / tier.quota) * 100) : 0;
        const isSoldOut = tier.available_quota <= 0;

        return (
          <div
            key={tier.id}
            className="p-4 sm:p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:bg-muted/25 transition-colors"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={`size-10 rounded-lg flex items-center justify-center shrink-0 border ${
                  tier.is_active
                    ? 'bg-success-soft border-success-border text-success'
                    : 'bg-muted/40 border-border text-muted-foreground'
                }`}
              >
                <Ticket className="size-5" />
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-sm sm:text-base font-semibold text-foreground tracking-tight">
                    {tier.name}
                  </h4>

                  {tier.is_active ? (
                    <Badge variant="outline" className="border-success-border bg-success-soft text-success">
                      <CheckCircle2 /> Aktif
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="text-muted-foreground">
                      <XCircle /> Ditutup
                    </Badge>
                  )}

                  {isSoldOut && (
                    <Badge variant="destructive">
                      <AlertCircle /> Habis
                    </Badge>
                  )}
                </div>

                <p className="text-xs sm:text-sm text-primary-content font-semibold mt-1 tabular-nums">
                  {formatPrice(tier.price)}{' '}
                  <span className="text-xs text-muted-foreground font-normal">
                    / tiket (maks {tier.max_per_order}/order)
                  </span>
                </p>

                {tier.description && (
                  <p className="text-xs text-muted-foreground mt-1 max-w-xl leading-relaxed">
                    {tier.description}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-5 w-full md:w-auto pt-3 md:pt-0 border-t md:border-t-0">
              <div className="w-40 text-right">
                <div className="flex justify-between text-micro text-muted-foreground mb-1.5 tabular-nums">
                  <span>Terjual: {sold}</span>
                  <span className="font-semibold text-foreground">
                    Sisa: {tier.available_quota}
                  </span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      percentSold >= 100
                        ? 'bg-danger-solid'
                        : percentSold >= 80
                        ? 'bg-primary'
                        : 'bg-success-solid'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(0, percentSold))}%` }}
                  />
                </div>
                <span className="text-nano text-muted-foreground mt-1 block tabular-nums">
                  Kapasitas: {tier.quota} tiket
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => onEdit(tier)}
                  aria-label={`Edit ${tier.name}`}
                  title="Edit Tiket"
                  className="cursor-pointer"
                >
                  <Edit2 />
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  onClick={() => tier.id && onDelete(tier.id)}
                  aria-label={`Hapus ${tier.name}`}
                  title="Hapus Tiket"
                  className="cursor-pointer"
                >
                  <Trash2 />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
