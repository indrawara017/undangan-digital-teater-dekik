'use client';

import {
  Edit2,
  Trash2,
  ShoppingBag,
  Sparkles,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { getMerchandiseImageUrl } from '@/lib/assets';
import { normalizeMerchandiseVariants } from '@/lib/merchandise';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  AdminDataTable,
  AdminEmptyState,
  type AdminDataColumn,
} from '@/app/admin/_components';
import type { MerchandiseItem } from './merchandise-modal';

interface MerchandiseListProps {
  products: MerchandiseItem[];
  onEditProduct: (product: MerchandiseItem) => void;
  onDeleteProduct: (product: MerchandiseItem) => void;
  onToggleActive: (product: MerchandiseItem) => void;
  loading: boolean;
}

export function MerchandiseList({
  products,
  onEditProduct,
  onDeleteProduct,
  onToggleActive,
  loading,
}: MerchandiseListProps) {
  const getStockClass = (stock: number) => {
    if (stock > 10) return 'border-success-border bg-success-soft text-success';
    if (stock > 0) return 'border-warning-border bg-warning-soft text-warning';
    return '';
  };

  const columns: AdminDataColumn<MerchandiseItem>[] = [
    {
      id: 'no',
      header: 'No',
      headClassName: 'w-12 text-center',
      cellClassName: 'text-center text-muted-foreground font-mono tabular-nums',
      cell: (_item, idx) => idx + 1,
    },
    {
      id: 'product',
      header: 'Produk Merchandise',
      cell: (item) => (
        <div className="flex items-center gap-3">
          <div className="size-11 rounded-lg overflow-hidden bg-muted border shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getMerchandiseImageUrl(item.image_url)}
              alt={item.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <span className="truncate max-w-[220px]">{item.name}</span>
              {item.is_featured && (
                <span title="Produk Unggulan">
                  <Sparkles className="size-3.5 text-primary fill-primary shrink-0" />
                </span>
              )}
            </div>
            {item.description && (
              <p className="text-micro text-muted-foreground line-clamp-1 max-w-[220px] mt-0.5">
                {item.description}
              </p>
            )}
            {(item.image_urls?.length || 0) > 1 && (
              <p className="text-nano text-primary-content mt-0.5">
                {item.image_urls?.length} foto
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'category',
      header: 'Kategori & Pementasan',
      cell: (item) => (
        <>
          <Badge variant="secondary">{item.category}</Badge>
          <div className="text-micro text-muted-foreground mt-1">
            {item.events?.title ? (
              <span className="text-primary-content font-medium">{item.events.title}</span>
            ) : (
              <span>Umum Dekik</span>
            )}
          </div>
        </>
      ),
    },
    {
      id: 'variants',
      header: 'Varian / Ukuran',
      cell: (item) => {
        const groups = normalizeMerchandiseVariants(item.variants);
        if (groups.length === 0) {
          return <span className="text-micro text-muted-foreground">-</span>;
        }
        return (
          <div className="flex flex-col gap-1 max-w-[210px]">
            {groups.map((group) => (
              <div key={group.name} className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-medium text-muted-foreground">
                  {group.name}:
                </span>
                {group.options.map((opt) => {
                  const linkedImg = group.optionImages?.[opt];
                  return (
                    <Badge key={opt} variant="outline" className="text-nano px-1.5 py-0 gap-1">
                      {linkedImg && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getMerchandiseImageUrl(linkedImg)}
                          alt=""
                          className="size-3 rounded-xs object-cover shrink-0"
                        />
                      )}
                      <span>{opt}</span>
                    </Badge>
                  );
                })}
              </div>
            ))}
          </div>
        );
      },
    },
    {
      id: 'price',
      header: 'Harga (IDR)',
      headClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (item) => (
        <span className="font-mono font-semibold text-foreground tabular-nums">
          Rp {item.price.toLocaleString('id-ID')}
        </span>
      ),
    },
    {
      id: 'stock',
      header: 'Stok',
      headClassName: 'text-center',
      cellClassName: 'text-center',
      cell: (item) => (
        <Badge
          variant={item.stock <= 0 ? 'destructive' : 'outline'}
          className={`font-mono tabular-nums ${getStockClass(item.stock)}`}
        >
          {item.stock} pcs
        </Badge>
      ),
    },
    {
      id: 'status',
      header: 'Status',
      headClassName: 'text-center',
      cellClassName: 'text-center',
      cell: (item) => (
        <button
          type="button"
          onClick={() => onToggleActive(item)}
          className="inline-flex cursor-pointer"
        >
          {item.is_active ? (
            <Badge variant="outline" className="border-success-border bg-success-soft text-success">
              <CheckCircle2 />
              <span>Aktif</span>
            </Badge>
          ) : (
            <Badge variant="outline" className="text-muted-foreground">
              <XCircle />
              <span>Nonaktif</span>
            </Badge>
          )}
        </button>
      ),
    },
    {
      id: 'actions',
      header: 'Aksi',
      headClassName: 'text-right',
      cellClassName: 'text-right',
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => onEditProduct(item)}
            aria-label={`Edit ${item.name}`}
            title="Edit Produk"
            className="cursor-pointer"
          >
            <Edit2 />
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="icon-sm"
            onClick={() => onDeleteProduct(item)}
            aria-label={`Hapus ${item.name}`}
            title="Hapus Produk"
            className="cursor-pointer"
          >
            <Trash2 />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Card className="overflow-hidden py-0">
      <AdminDataTable
        data={products}
        columns={columns}
        keyExtractor={(item, idx) => item.id || `${item.name}-${idx}`}
        loading={loading}
        loadingText="Memuat katalog merchandise..."
        emptyState={
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={ShoppingBag}
              title="Belum Ada Merchandise"
              description="Belum ada produk merchandise yang terdaftar untuk filter atau kata kunci pencarian ini."
            />
          </div>
        }
        renderMobileCard={(item) => (
          <div className="p-4 flex flex-col gap-3">
            <div className="flex items-start gap-3">
              <div className="size-14 rounded-lg overflow-hidden bg-muted border shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={getMerchandiseImageUrl(item.image_url)}
                  alt={item.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="font-semibold text-sm text-foreground flex items-center gap-1.5 min-w-0">
                    <span className="truncate">{item.name}</span>
                    {item.is_featured && (
                      <Sparkles className="size-3.5 text-primary fill-primary shrink-0" />
                    )}
                  </div>
                  <Badge
                    variant={item.stock <= 0 ? 'destructive' : 'outline'}
                    className={`font-mono tabular-nums ${getStockClass(item.stock)}`}
                  >
                    {item.stock} pcs
                  </Badge>
                </div>
                <p className="text-xs text-primary-content font-semibold font-mono tabular-nums mt-0.5">
                  Rp {item.price.toLocaleString('id-ID')}
                </p>
                <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                  <Badge variant="secondary">{item.category}</Badge>
                  <button
                    type="button"
                    onClick={() => onToggleActive(item)}
                    className="inline-flex cursor-pointer"
                  >
                    <Badge
                      variant="outline"
                      className={
                        item.is_active
                          ? 'border-success-border bg-success-soft text-success'
                          : 'text-muted-foreground'
                      }
                    >
                      {item.is_active ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onEditProduct(item)}
                className="flex-1 cursor-pointer"
              >
                <Edit2 />
                <span>Edit</span>
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                onClick={() => onDeleteProduct(item)}
                className="flex-1 cursor-pointer"
              >
                <Trash2 />
                <span>Hapus</span>
              </Button>
            </div>
          </div>
        )}
      />
    </Card>
  );
}
