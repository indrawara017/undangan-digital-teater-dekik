'use client';

import { useCallback, useEffect, useState } from 'react';
import { History, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { PAGINATION_LIMITS } from '@/lib/config/limits';
import { applyQueryRange } from '@/lib/pagination';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StatusBadge, type AppStatus } from '@/components/ui/status-badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AdminEmptyState, AdminPagination } from '@/app/admin/_components';

interface ScanLogRow {
  id: string;
  event_id: string | null;
  ticket_code: string;
  scan_status: string;
  scanned_at: string;
  metadata?: Record<string, unknown> | null;
}

const SCAN_STATUS_MAP: Record<string, { status: AppStatus; label: string }> = {
  success: { status: 'success', label: 'Berhasil Masuk' },
  already_checked_in: { status: 'warning', label: 'Scan Ganda' },
  event_mismatch: { status: 'error', label: 'Salah Pementasan' },
  unpaid: { status: 'warning', label: 'Belum Lunas' },
  legacy: { status: 'warning', label: 'Tiket Legacy' },
};

export function ScanLogsPanel({
  selectedEventId,
  refreshKey = 0,
}: {
  selectedEventId: string;
  refreshKey?: number;
}) {
  const [logs, setLogs] = useState<ScanLogRow[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const queryLogs = useCallback(async () => {
    let query = supabase
      .from('scan_logs')
      .select('id, event_id, ticket_code, scan_status, scanned_at, metadata', {
        count: 'exact',
      })
      .order('scanned_at', { ascending: false });

    if (selectedEventId && typeof query.eq === 'function') {
      query = query.eq('event_id', selectedEventId);
    }

    const rangedQuery = applyQueryRange(query, page, PAGINATION_LIMITS.adminPageSize);
    const { data, count } = await rangedQuery;
    const rows = (data as ScanLogRow[] | null) ?? [];
    return {
      rows,
      count: typeof count === 'number' ? count : rows.length,
    };
  }, [page, selectedEventId]);

  const handleManualRefresh = async () => {
    setLoading(true);
    try {
      const result = await queryLogs();
      setLogs(result.rows);
      setTotalCount(result.count);
    } catch {
      setLogs([]);
      setTotalCount(0);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    queryLogs()
      .then((result) => {
        if (!active) return;
        setLogs(result.rows);
        setTotalCount(result.count);
      })
      .catch(() => {
        if (!active) return;
        setLogs([]);
        setTotalCount(0);
      });
    return () => {
      active = false;
    };
  }, [queryLogs, refreshKey]);

  return (
    <Card className="overflow-hidden py-0">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 px-4 py-3">
        <div className="flex items-center gap-2 min-w-0">
          <History className="size-4 text-muted-foreground shrink-0" />
          <h3 className="text-sm font-semibold text-foreground truncate">
            Riwayat Scan Gate
          </h3>
          <span className="text-xs text-muted-foreground tabular-nums">
            ({totalCount})
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 gap-1.5 text-xs"
          onClick={() => void handleManualRefresh()}
          disabled={loading}
        >
          <RefreshCw className={`size-3.5 ${loading ? 'animate-spin' : ''}`} />
          Segarkan
        </Button>
      </div>

      {logs.length === 0 ? (
        <div className="p-4 sm:p-6">
          <AdminEmptyState
            icon={History}
            title="Belum Ada Riwayat Scan"
            description="Riwayat pemindaian QR tiket publik maupun tamu undangan VIP akan tercatat di sini."
          />
        </div>
      ) : (
        <>
          <div className="hidden md:block">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead className="text-micro uppercase tracking-wider">Waktu</TableHead>
                  <TableHead className="text-micro uppercase tracking-wider">Kode Tiket / Undangan</TableHead>
                  <TableHead className="text-micro uppercase tracking-wider">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.map((row) => {
                  const mapped = SCAN_STATUS_MAP[row.scan_status] ?? {
                    status: 'pending' as AppStatus,
                    label: row.scan_status,
                  };
                  return (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap tabular-nums">
                        {new Date(row.scanned_at).toLocaleString('id-ID', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-medium text-foreground">
                        {row.ticket_code}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={mapped.status} label={mapped.label} />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>

          <div className="divide-y md:hidden">
            {logs.map((row) => {
              const mapped = SCAN_STATUS_MAP[row.scan_status] ?? {
                status: 'pending' as AppStatus,
                label: row.scan_status,
              };
              return (
                <div key={row.id} className="flex items-center justify-between gap-3 p-3.5">
                  <div className="min-w-0 space-y-1">
                    <p className="font-mono text-xs font-semibold text-foreground truncate">
                      {row.ticket_code}
                    </p>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {new Date(row.scanned_at).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </p>
                  </div>
                  <StatusBadge status={mapped.status} label={mapped.label} />
                </div>
              );
            })}
          </div>

          <AdminPagination
            page={page}
            totalCount={totalCount}
            onPageChange={setPage}
            itemLabel="riwayat scan"
            loading={loading}
          />
        </>
      )}
    </Card>
  );
}
