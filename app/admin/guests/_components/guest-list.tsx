'use client';

import { useState } from 'react';
import {
  Edit2,
  Trash2,
  MessageCircle,
  Link as LinkIcon,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  MoreVertical,
  Users,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminEmptyState } from '@/app/admin/_components';
import type { GuestItem } from '@/lib/types';

type GuestSortKey = 'name' | 'gender' | 'category' | 'created_at';

interface GuestListProps {
  guests: GuestItem[];
  loading?: boolean;
  onEditGuest: (g: GuestItem) => void;
  onDeleteGuest: (g: GuestItem) => void;
  onAddGuest?: () => void;
}

export function GuestList({
  guests,
  loading = false,
  onEditGuest,
  onDeleteGuest,
  onAddGuest,
}: GuestListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortConfig, setSortConfig] = useState<{
    key: GuestSortKey;
    direction: 'asc' | 'desc';
  }>({ key: 'created_at', direction: 'desc' });

  const itemsPerPage = 10;

  const sortedGuests = [...guests].sort((a, b) => {
    const aVal = (a[sortConfig.key] || '').toLowerCase();
    const bVal = (b[sortConfig.key] || '').toLowerCase();

    if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
    if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sortedGuests.length / itemsPerPage));
  const safePage = Math.min(currentPage, totalPages);
  const startIndex = (safePage - 1) * itemsPerPage;
  const paginatedGuests = sortedGuests.slice(startIndex, startIndex + itemsPerPage);

  const getCategoryClass = (category: string) => {
    switch (category) {
      case 'Alumni':
        return 'border-info-border bg-info-soft text-info';
      case 'Teater':
        return 'border-primary-border bg-primary-soft text-primary-content';
      default:
        return '';
    }
  };

  const handleSort = (key: GuestSortKey) => {
    let direction: 'asc' | 'desc' = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') direction = 'desc';
    setSortConfig({ key, direction });
    setCurrentPage(1);
  };

  const copyLink = (slug: string) => {
    const url = `${window.location.origin}/undangan/${slug}`;
    navigator.clipboard.writeText(url);
    toast.success('Tautan undangan berhasil disalin!');
  };

  if (loading && guests.length === 0) {
    return (
      <p className="p-8 text-xs text-muted-foreground text-center">
        Memuat daftar tamu...
      </p>
    );
  }

  if (guests.length === 0) {
    return (
      <div className="p-4 sm:p-6">
        <AdminEmptyState
          icon={Users}
          title="Belum Ada Data Tamu"
          description="Belum ada tamu undangan yang cocok atau terdaftar. Tambahkan tamu untuk mulai mendistribusikan undangan digital."
          actionLabel={onAddGuest ? 'Tambah Tamu Pertama' : undefined}
          onAction={onAddGuest}
        />
      </div>
    );
  }

  const renderActionMenu = (g: GuestItem) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={`Menu aksi untuk ${g.name}`}
          className="cursor-pointer"
        >
          <MoreVertical />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem onClick={() => copyLink(g.slug)} className="cursor-pointer">
          <LinkIcon />
          <span>Salin Tautan</span>
        </DropdownMenuItem>
        {g.whatsapp && (
          <DropdownMenuItem asChild className="cursor-pointer">
            <a
              href={`https://wa.me/${g.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle />
              <span>Chat WA</span>
            </a>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onClick={() => onEditGuest(g)} className="cursor-pointer">
          <Edit2 />
          <span>Edit</span>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          variant="destructive"
          onClick={() => onDeleteGuest(g)}
          className="cursor-pointer"
        >
          <Trash2 />
          <span>Hapus</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex flex-col h-full">
      <div className="hidden md:block">
        <Table>
          <TableHeader className="bg-muted/50">
            <TableRow>
              <TableHead className="px-5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSort('name')}
                  className="-ml-2 h-8 px-2 text-micro uppercase tracking-wider cursor-pointer"
                >
                  <span>Nama</span>
                  <ArrowUpDown />
                </Button>
              </TableHead>
              <TableHead className="px-5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSort('gender')}
                  className="-ml-2 h-8 px-2 text-micro uppercase tracking-wider cursor-pointer"
                >
                  <span>Jenis Kelamin</span>
                  <ArrowUpDown />
                </Button>
              </TableHead>
              <TableHead className="px-5">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSort('category')}
                  className="-ml-2 h-8 px-2 text-micro uppercase tracking-wider cursor-pointer"
                >
                  <span>Kategori</span>
                  <ArrowUpDown />
                </Button>
              </TableHead>
              <TableHead className="px-5 text-micro uppercase tracking-wider">
                WhatsApp
              </TableHead>
              <TableHead className="px-5 text-center text-micro uppercase tracking-wider">
                Aksi
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedGuests.map((g) => (
              <TableRow key={g.id}>
                <TableCell className="px-5 py-3.5 font-medium text-foreground">
                  {g.name}
                </TableCell>
                <TableCell className="px-5 py-3.5 text-muted-foreground text-xs sm:text-sm">
                  {g.gender || '-'}
                </TableCell>
                <TableCell className="px-5 py-3.5">
                  <Badge variant="outline" className={getCategoryClass(g.category || 'Alumni')}>
                    {g.category || 'Alumni'}
                  </Badge>
                </TableCell>
                <TableCell className="px-5 py-3.5 text-muted-foreground font-mono text-xs tabular-nums">
                  {g.whatsapp || '-'}
                </TableCell>
                <TableCell className="px-5 py-3.5 text-center">
                  {renderActionMenu(g)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="md:hidden flex flex-col divide-y">
        {paginatedGuests.map((g) => (
          <div key={g.id} className="flex flex-col p-4 gap-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col min-w-0">
                <span className="font-semibold text-foreground text-sm truncate">
                  {g.name}
                </span>
                <span className="text-xs text-muted-foreground mt-0.5 font-mono tabular-nums">
                  {g.gender || '-'} • {g.whatsapp || 'Tidak ada WA'}
                </span>
              </div>
              {renderActionMenu(g)}
            </div>

            <div className="flex items-center gap-2">
              <Badge variant="outline" className={getCategoryClass(g.category || 'Alumni')}>
                {g.category || 'Alumni'}
              </Badge>
            </div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 border-t bg-muted/25 mt-auto">
          <span className="text-xs text-muted-foreground font-medium tabular-nums">
            Menampilkan {startIndex + 1}–{Math.min(startIndex + itemsPerPage, sortedGuests.length)} dari{' '}
            {sortedGuests.length} tamu
          </span>
          <div className="flex items-center gap-1 self-end sm:self-auto">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Halaman sebelumnya"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="cursor-pointer"
            >
              <ChevronLeft />
            </Button>
            <div className="flex items-center gap-1 px-1">
              {Array.from({ length: totalPages }).map((_, i) => {
                if (totalPages > 5) {
                  if (i !== 0 && i !== totalPages - 1 && Math.abs(safePage - 1 - i) > 1) {
                    if (i === 1 || i === totalPages - 2) {
                      return (
                        <span key={i} className="text-muted-foreground px-1 text-xs">
                          ...
                        </span>
                      );
                    }
                    return null;
                  }
                }
                return (
                  <Button
                    key={i}
                    type="button"
                    size="icon-sm"
                    variant={safePage === i + 1 ? 'default' : 'ghost'}
                    onClick={() => setCurrentPage(i + 1)}
                    className="tabular-nums cursor-pointer"
                  >
                    {i + 1}
                  </Button>
                );
              })}
            </div>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Halaman berikutnya"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="cursor-pointer"
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
