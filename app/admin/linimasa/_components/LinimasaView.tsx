'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Edit2,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Theater,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import {
  DEFAULT_TIMELINE,
  mergeTimelineWithEvents,
  type TimelineEventItem,
  type TimelineSourceEvent,
} from '@/lib/config';
import { getReferenceTimestamp, isPublicEventCompleted } from '@/lib/public-events';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import {
  readStoredTimeline,
  syncGlobalHistoryWithEvents,
  writeStoredTimeline,
} from '@/lib/timeline-sync';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminEmptyState,
  AdminSearchInput,
  AdminStatStrip,
  ConfirmAlertDialog,
} from '@/app/admin/_components';

const EMPTY_FORM: TimelineEventItem = {
  year: '',
  title: '',
  desc: '',
  tag: '',
};

export function LinimasaView() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncingEvents, setSyncingEvents] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEventItem[]>(DEFAULT_TIMELINE);
  const [searchQuery, setSearchQuery] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'event' | 'community'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [formState, setFormState] = useState<TimelineEventItem>(EMPTY_FORM);
  const [pendingDeleteIndex, setPendingDeleteIndex] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const [baseTimeline, eventsRes] = await Promise.all([
          readStoredTimeline(),
          supabase
            .from('events')
            .select('id, title, slug, creator, date, end_date, status, description')
            .order('date', { ascending: true }),
        ]);

        if (!active) return;

        const dbEvents = (eventsRes.data as TimelineSourceEvent[] | null) ?? [];
        const merged = mergeTimelineWithEvents(
          baseTimeline,
          dbEvents,
          getReferenceTimestamp(),
        );
        setTimeline(merged);
      } catch (e) {
        console.error('Failed to parse history:', e);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadHistory();
    return () => {
      active = false;
    };
  }, []);

  const persistTimeline = async (
    nextList: TimelineEventItem[],
    successMessage: string,
  ): Promise<boolean> => {
    setSaving(true);
    try {
      await writeStoredTimeline(nextList);
      setTimeline(nextList);
      void revalidatePublicContent();
      toast.success(successMessage);
      return true;
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan linimasa: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleSyncFromEvents = async () => {
    setSyncingEvents(true);
    try {
      const { data: events, error } = await supabase
        .from('events')
        .select('id, title, slug, creator, date, end_date, status, description')
        .order('date', { ascending: true });

      if (error) throw error;

      if (!events || events.length === 0) {
        toast.warning('Belum ada data pementasan di database.');
        return;
      }

      const now = getReferenceTimestamp();
      const sourceEvents = events as TimelineSourceEvent[];
      const completedCount = sourceEvents.filter((ev) =>
        isPublicEventCompleted(ev, now)
      ).length;
      const upcomingCount = sourceEvents.length - completedCount;

      const finalList = await syncGlobalHistoryWithEvents(sourceEvents, now);
      setTimeline(finalList);
      void revalidatePublicContent();
      toast.success(
        `Linimasa disinkronkan dengan ${sourceEvents.length} pementasan (${upcomingCount} akan dimulai, ${completedCount} selesai).`
      );
    } catch (err: unknown) {
      toast.error(
        'Gagal menarik pementasan: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSyncingEvents(false);
    }
  };

  const openAddModal = () => {
    setEditingIndex(null);
    setFormState({
      id: `history-${Date.now()}`,
      year: new Date().getFullYear().toString(),
      title: '',
      tag: 'Karya Teater',
      desc: '',
    });
    setIsModalOpen(true);
  };

  const openEditModal = (index: number) => {
    const target = timeline[index];
    if (!target) return;
    setEditingIndex(index);
    setFormState({ ...target });
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formState.title.trim() || !formState.year.trim()) return;

    const cleanedItem: TimelineEventItem = {
      ...formState,
      id: formState.id || `history-${Date.now()}`,
      year: formState.year.trim(),
      title: formState.title.trim(),
      tag: formState.tag.trim() || 'Karya Teater',
      desc: formState.desc.trim(),
    };

    const nextList =
      editingIndex !== null
        ? timeline.map((item, idx) => (idx === editingIndex ? cleanedItem : item))
        : [cleanedItem, ...timeline];

    const ok = await persistTimeline(
      nextList,
      editingIndex !== null
        ? 'Momen linimasa berhasil diperbarui!'
        : 'Momen linimasa berhasil ditambahkan!',
    );

    if (ok) {
      setIsModalOpen(false);
    }
  };

  const handleMoveTimelineItem = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= timeline.length) return;
    const nextList = [...timeline];
    const [moved] = nextList.splice(index, 1);
    nextList.splice(targetIndex, 0, moved);
    await persistTimeline(nextList, 'Urutan linimasa diperbarui.');
  };

  const executeDeleteTimelineItem = async () => {
    if (pendingDeleteIndex === null) return;
    const nextList = timeline.filter((_, i) => i !== pendingDeleteIndex);
    await persistTimeline(nextList, 'Momen linimasa berhasil dihapus.');
  };

  const linkedEventCount = timeline.filter((item) => Boolean(item.eventId)).length;
  const communityMilestoneCount = Math.max(0, timeline.length - linkedEventCount);

  const visibleItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return timeline
      .map((item, idx) => ({ item, idx }))
      .filter(({ item }) => {
        if (sourceFilter === 'event' && !item.eventId) return false;
        if (sourceFilter === 'community' && item.eventId) return false;
        if (!q) return true;
        return (
          item.title.toLowerCase().includes(q) ||
          item.year.toLowerCase().includes(q) ||
          (item.tag || '').toLowerCase().includes(q) ||
          (item.desc || '').toLowerCase().includes(q)
        );
      });
  }, [timeline, searchQuery, sourceFilter]);

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Linimasa"
        items={[
          { label: 'Total Momen', value: timeline.length, icon: Calendar },
          { label: 'Dari Pementasan', value: linkedEventCount, icon: Theater },
          { label: 'Tonggak Komunitas', value: communityMilestoneCount, icon: Sparkles },
        ]}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari tahun, judul momen, atau tag..."
          ariaLabel="Cari momen linimasa"
          clearLabel="Hapus pencarian linimasa"
        />

        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={sourceFilter}
            onValueChange={(val) =>
              setSourceFilter(val as 'all' | 'event' | 'community')
            }
          >
            <SelectTrigger
              className="flex-1 sm:w-44"
              aria-label="Filter sumber linimasa"
            >
              <SelectValue placeholder="Semua Sumber" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Sumber</SelectItem>
              <SelectItem value="event">Dari Pementasan</SelectItem>
              <SelectItem value="community">Tonggak Komunitas</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            variant="outline"
            onClick={handleSyncFromEvents}
            disabled={syncingEvents || saving}
            title="Tarik dan sinkronkan seluruh pementasan (akan dimulai & selesai) ke linimasa"
            className="shrink-0 cursor-pointer"
          >
            <RefreshCw className={syncingEvents ? 'animate-spin' : ''} />
            <span>{syncingEvents ? 'Menyinkronkan...' : 'Sinkron Pementasan'}</span>
          </Button>

          <Button
            type="button"
            onClick={openAddModal}
            className="shrink-0 cursor-pointer"
          >
            <Plus />
            <span>Tambah Momen</span>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden py-0">
        {loading ? (
          <p className="p-8 text-xs text-muted-foreground text-center">
            Memuat linimasa sejarah...
          </p>
        ) : timeline.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={History}
              title="Belum Ada Momen Linimasa"
              description="Tambahkan momen penting secara manual atau sinkronkan data pementasan Teater Dekik."
              actionLabel="Tambah Momen"
              onAction={openAddModal}
            />
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={History}
              title="Tidak Ditemukan"
              description={
                searchQuery
                  ? `Tidak ada momen yang cocok dengan "${searchQuery}".`
                  : 'Tidak ada momen pada filter sumber yang dipilih.'
              }
              actionLabel="Reset Filter"
              onAction={() => {
                setSearchQuery('');
                setSourceFilter('all');
              }}
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-5 w-36 text-micro uppercase tracking-wider">
                      Waktu / Tahun
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Momen &amp; Deskripsi
                    </TableHead>
                    <TableHead className="px-5 w-56 text-micro uppercase tracking-wider">
                      Kategori &amp; Status
                    </TableHead>
                    <TableHead className="px-5 w-44 text-right text-micro uppercase tracking-wider">
                      Aksi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visibleItems.map(({ item, idx }) => (
                    <TableRow key={item.id || idx}>
                      <TableCell className="px-5 py-3.5">
                        <Badge variant="outline" className="font-mono tabular-nums">
                          {item.year}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5 max-w-md whitespace-normal">
                        <p className="font-medium text-foreground">{item.title}</p>
                        {item.desc && (
                          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">
                            {item.desc}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="px-5 py-3.5">
                        <Badge
                          variant={item.eventId ? 'secondary' : 'outline'}
                          className={
                            item.eventStatus === 'upcoming'
                              ? 'border-primary-border bg-primary-soft text-primary-content'
                              : undefined
                          }
                        >
                          {item.tag || (item.eventId ? 'Pementasan' : 'Komunitas')}
                        </Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            disabled={idx === 0 || saving}
                            onClick={() => void handleMoveTimelineItem(idx, -1)}
                            aria-label={`Pindahkan ${item.title} ke atas`}
                            title="Pindah ke atas"
                            className="cursor-pointer"
                          >
                            <ArrowUp />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            disabled={idx === timeline.length - 1 || saving}
                            onClick={() => void handleMoveTimelineItem(idx, 1)}
                            aria-label={`Pindahkan ${item.title} ke bawah`}
                            title="Pindah ke bawah"
                            className="cursor-pointer"
                          >
                            <ArrowDown />
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon-sm"
                            onClick={() => openEditModal(idx)}
                            aria-label={`Edit ${item.title}`}
                            title="Edit Momen"
                            className="cursor-pointer"
                          >
                            <Edit2 />
                          </Button>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon-sm"
                            onClick={() => setPendingDeleteIndex(idx)}
                            aria-label={`Hapus momen ${item.title}`}
                            title="Hapus Momen"
                            className="cursor-pointer"
                          >
                            <Trash2 />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y">
              {visibleItems.map(({ item, idx }) => (
                <div
                  key={item.id || idx}
                  className="p-4 flex flex-col gap-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="outline" className="font-mono tabular-nums">
                          {item.year}
                        </Badge>
                        {item.tag && (
                          <Badge
                            variant="secondary"
                            className={`text-[11px] ${
                              item.eventStatus === 'upcoming'
                                ? 'border-primary-border bg-primary-soft text-primary-content'
                                : ''
                            }`}
                          >
                            {item.tag}
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      {item.desc && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {item.desc}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      disabled={idx === 0 || saving}
                      onClick={() => void handleMoveTimelineItem(idx, -1)}
                      aria-label={`Pindahkan ${item.title} ke atas`}
                      className="cursor-pointer"
                    >
                      <ArrowUp />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      disabled={idx === timeline.length - 1 || saving}
                      onClick={() => void handleMoveTimelineItem(idx, 1)}
                      aria-label={`Pindahkan ${item.title} ke bawah`}
                      className="cursor-pointer"
                    >
                      <ArrowDown />
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-sm"
                      onClick={() => openEditModal(idx)}
                      aria-label={`Edit ${item.title}`}
                      className="cursor-pointer"
                    >
                      <Edit2 />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-sm"
                      onClick={() => setPendingDeleteIndex(idx)}
                      aria-label={`Hapus momen ${item.title}`}
                      className="cursor-pointer"
                    >
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      <Dialog
        open={isModalOpen}
        onOpenChange={(open) => !open && !saving && setIsModalOpen(false)}
      >
        <DialogContent showCloseButton={false} className="sm:max-w-sm">
          <DialogHeader centered>
            <DialogTitle>
              {editingIndex !== null ? 'Edit Momen' : 'Tambah Momen'}
            </DialogTitle>
          </DialogHeader>

          <form
            onSubmit={handleSaveModal}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            <DialogBody className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="timeline-year">Tahun / Tanggal</Label>
                <Input
                  id="timeline-year"
                  type="text"
                  placeholder="Contoh: 2026 atau 18 Juli 2010"
                  value={formState.year}
                  onChange={(e) =>
                    setFormState({ ...formState, year: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timeline-title">Judul Momen / Pementasan</Label>
                <Input
                  id="timeline-title"
                  type="text"
                  placeholder="Masukkan judul momen"
                  value={formState.title}
                  onChange={(e) =>
                    setFormState({ ...formState, title: e.target.value })
                  }
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timeline-tag">Kategori / Tag</Label>
                <Input
                  id="timeline-tag"
                  type="text"
                  placeholder="Contoh: Kelahiran, Pentas Pertama"
                  value={formState.tag}
                  onChange={(e) =>
                    setFormState({ ...formState, tag: e.target.value })
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="timeline-desc">Deskripsi Singkat</Label>
                <Textarea
                  id="timeline-desc"
                  rows={3}
                  placeholder="Tuliskan cerita singkat momen ini..."
                  value={formState.desc}
                  onChange={(e) =>
                    setFormState({ ...formState, desc: e.target.value })
                  }
                  className="min-h-[80px] resize-none"
                />
              </div>
            </DialogBody>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                disabled={saving}
                className="cursor-pointer"
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving} className="cursor-pointer">
                {saving && <Loader2 className="animate-spin" />}
                <span>{saving ? 'Menyimpan...' : 'Simpan'}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmAlertDialog
        open={pendingDeleteIndex !== null}
        onOpenChange={(open) => !open && setPendingDeleteIndex(null)}
        title={`Hapus momen "${
          pendingDeleteIndex !== null ? timeline[pendingDeleteIndex]?.title || 'ini' : 'ini'
        }"?`}
        description="Momen ini akan dihapus dari daftar linimasa sejarah Teater Dekik."
        confirmLabel="Hapus Momen"
        onConfirm={executeDeleteTimelineItem}
      />
    </div>
  );
}
