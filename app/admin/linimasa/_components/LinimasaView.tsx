'use client';

import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  History,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Theater,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { DEFAULT_TIMELINE, type TimelineEventItem } from '@/lib/config';
import { revalidatePublicContent } from '@/lib/revalidate-client';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  AdminEmptyState,
  AdminMetricCard,
  AdminPageHeader,
} from '@/app/admin/_components';

export function LinimasaView() {
  const [loading, setLoading] = useState(true);
  const [savingHistory, setSavingHistory] = useState(false);
  const [syncingEvents, setSyncingEvents] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [timeline, setTimeline] = useState<TimelineEventItem[]>(DEFAULT_TIMELINE);

  useEffect(() => {
    let active = true;

    const loadHistory = async () => {
      try {
        const { data } = await supabase.storage
          .from('assets')
          .download('global/history.json');
        if (!active) return;
        if (data) {
          const text = await data.text();
          const parsed = JSON.parse(text) as TimelineEventItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            setTimeline(parsed);
          }
        }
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

  const saveHistory = async () => {
    setSavingHistory(true);
    try {
      const file = new Blob([JSON.stringify(timeline, null, 2)], {
        type: 'application/json',
      });
      const { error } = await supabase.storage
        .from('assets')
        .upload('global/history.json', file, {
          upsert: true,
          cacheControl: '300',
        });

      if (error) throw error;
      setHasUnsavedChanges(false);
      void revalidatePublicContent();
      toast.success('Linimasa sejarah berhasil disimpan!');
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan linimasa: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSavingHistory(false);
    }
  };

  const handleSyncFromEvents = async () => {
    setSyncingEvents(true);
    try {
      const { data: events, error } = await supabase
        .from('events')
        .select('id, title, creator, date, description')
        .order('date', { ascending: true });

      if (error) throw error;

      if (!events || events.length === 0) {
        toast.warning('Belum ada data pementasan di database.');
        return;
      }

      const generated: TimelineEventItem[] = events.map((ev) => {
        let year = new Date().getFullYear().toString();
        if (ev.date) {
          const d = new Date(ev.date);
          if (!isNaN(d.getFullYear())) year = d.getFullYear().toString();
        }
        return {
          id: ev.id,
          year,
          title: ev.title,
          desc: ev.description || `Pementasan karya ${ev.creator || 'Teater Dekik'}.`,
          tag: ev.creator ? `Karya: ${ev.creator}` : 'Pementasan Teater',
          eventId: ev.id,
        };
      });

      const awalMula = timeline.find(
        (t) => t.tag?.toLowerCase().includes('kelahiran') || t.year === '18 Juli 2010'
      );
      const finalList = awalMula ? [awalMula, ...generated] : generated;

      setTimeline(finalList);
      setHasUnsavedChanges(true);
      toast.success(
        `Berhasil menarik ${generated.length} pementasan menjadi linimasa! Jangan lupa klik 'Simpan Linimasa'.`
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

  const handleAddTimelineItem = () => {
    const newItem: TimelineEventItem = {
      id: `history-${Date.now()}`,
      year: new Date().getFullYear().toString(),
      title: 'Momen / Pementasan Baru',
      desc: 'Deskripsi perjalanan artistik atau capaian pementasan...',
      tag: 'Karya Teater',
    };
    setTimeline((prev) => [newItem, ...prev]);
    setHasUnsavedChanges(true);
  };

  const handleUpdateTimelineItem = (
    index: number,
    field: keyof TimelineEventItem,
    value: string
  ) => {
    setTimeline((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
    setHasUnsavedChanges(true);
  };

  const handleMoveTimelineItem = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= timeline.length) return;
    setTimeline((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setHasUnsavedChanges(true);
  };

  const handleDeleteTimelineItem = (index: number) => {
    setTimeline((prev) => prev.filter((_, i) => i !== index));
    setHasUnsavedChanges(true);
  };

  const linkedEventCount = timeline.filter((item) => Boolean(item.eventId)).length;
  const communityMilestoneCount = Math.max(0, timeline.length - linkedEventCount);

  return (
    <div className="flex flex-col gap-5 pb-10">
      <AdminPageHeader
        icon={History}
        title="Linimasa Sejarah"
        badgeText={`${timeline.length} Momen`}
        description="Kelola tonggak sejarah komunitas dan histori pementasan yang tampil di halaman publik Tentang Kami."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={handleSyncFromEvents}
              disabled={syncingEvents}
              title="Tarik pementasan dari tabel database otomatis"
              className="cursor-pointer"
            >
              <RefreshCw className={syncingEvents ? 'animate-spin' : ''} />
              <span>{syncingEvents ? 'Menarik...' : 'Tarik dari Pementasan'}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleAddTimelineItem}
              className="cursor-pointer"
            >
              <Plus />
              <span>Tambah Momen</span>
            </Button>

            <Button
              type="button"
              onClick={saveHistory}
              disabled={savingHistory}
              className="cursor-pointer"
            >
              <Save />
              <span>{savingHistory ? 'Menyimpan...' : 'Simpan Linimasa'}</span>
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <AdminMetricCard
          label="Total Momen"
          value={timeline.length}
          icon={Calendar}
          tone="primary"
          hint="Seluruh catatan sejarah aktif"
        />
        <AdminMetricCard
          label="Dari Data Pementasan"
          value={linkedEventCount}
          icon={Theater}
          tone="info"
          hint="Tersinkron dari jadwal pementasan"
        />
        <AdminMetricCard
          label="Tonggak Komunitas"
          value={communityMilestoneCount}
          icon={Sparkles}
          tone="success"
          hint="Catatan lahir, regenerasi & arsip khusus"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
          <div>
            <CardTitle className="text-sm font-semibold">
              Daftar Momen &amp; Jejak Langkah
            </CardTitle>
            <CardDescription className="text-xs mt-0.5">
              Urutan dari atas ke bawah menentukan urutan tampilan di halaman Tentang Kami.
            </CardDescription>
          </div>

          {hasUnsavedChanges && (
            <Badge
              variant="outline"
              className="border-warning-border bg-warning-soft text-warning shrink-0"
            >
              Perubahan belum disimpan
            </Badge>
          )}
        </CardHeader>

        <CardContent className="flex flex-col gap-4 pt-4">
          {loading ? (
            <p className="py-8 text-center text-xs text-muted-foreground">
              Memuat linimasa sejarah...
            </p>
          ) : timeline.length === 0 ? (
            <AdminEmptyState
              icon={History}
              title="Belum Ada Momen Linimasa"
              description="Tambahkan momen penting secara manual atau tarik data otomatis dari daftar pementasan yang ada."
              actionLabel="Tambah Momen"
              onAction={handleAddTimelineItem}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {timeline.map((item, idx) => (
                <div
                  key={item.id || idx}
                  className="rounded-lg border bg-muted/20 p-4 flex flex-col gap-3"
                >
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-3">
                    <div className="w-full sm:w-32 shrink-0 space-y-1">
                      <Label
                        htmlFor={`timeline-year-${idx}`}
                        className="text-micro font-mono text-muted-foreground"
                      >
                        Tahun / Tanggal
                      </Label>
                      <Input
                        id={`timeline-year-${idx}`}
                        type="text"
                        value={item.year}
                        onChange={(e) =>
                          handleUpdateTimelineItem(idx, 'year', e.target.value)
                        }
                        className="font-bold text-primary-content"
                      />
                    </div>

                    <div className="flex-1 space-y-1">
                      <Label
                        htmlFor={`timeline-title-${idx}`}
                        className="text-micro font-mono text-muted-foreground"
                      >
                        Judul Momen / Pementasan
                      </Label>
                      <Input
                        id={`timeline-title-${idx}`}
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          handleUpdateTimelineItem(idx, 'title', e.target.value)
                        }
                        className="font-semibold"
                      />
                    </div>

                    <div className="w-full sm:w-48 shrink-0 space-y-1">
                      <Label
                        htmlFor={`timeline-tag-${idx}`}
                        className="text-micro font-mono text-muted-foreground"
                      >
                        Kategori / Tag
                      </Label>
                      <Input
                        id={`timeline-tag-${idx}`}
                        type="text"
                        value={item.tag}
                        onChange={(e) =>
                          handleUpdateTimelineItem(idx, 'tag', e.target.value)
                        }
                      />
                    </div>

                    <div className="flex items-center gap-1.5 self-end shrink-0">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={idx === 0}
                        onClick={() => handleMoveTimelineItem(idx, -1)}
                        aria-label={`Pindahkan ${item.title} ke atas`}
                        title="Pindah ke atas"
                        className="cursor-pointer"
                      >
                        <ArrowUp />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={idx === timeline.length - 1}
                        onClick={() => handleMoveTimelineItem(idx, 1)}
                        aria-label={`Pindahkan ${item.title} ke bawah`}
                        title="Pindah ke bawah"
                        className="cursor-pointer"
                      >
                        <ArrowDown />
                      </Button>
                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        onClick={() => handleDeleteTimelineItem(idx)}
                        aria-label={`Hapus momen ${item.title}`}
                        title="Hapus Momen"
                        className="cursor-pointer"
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label
                      htmlFor={`timeline-desc-${idx}`}
                      className="text-micro font-mono text-muted-foreground"
                    >
                      Deskripsi Singkat / Cerita
                    </Label>
                    <Textarea
                      id={`timeline-desc-${idx}`}
                      rows={2}
                      value={item.desc}
                      onChange={(e) =>
                        handleUpdateTimelineItem(idx, 'desc', e.target.value)
                      }
                      className="min-h-[68px] text-xs resize-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t">
            <p className="text-xs text-muted-foreground">
              Data tersimpan ke arsip publik dan otomatis memperbarui halaman Tentang Kami.
            </p>
            <Button
              type="button"
              onClick={saveHistory}
              disabled={savingHistory}
              className="w-full sm:w-auto cursor-pointer"
            >
              <Save />
              <span>{savingHistory ? 'Menyimpan Linimasa...' : 'Simpan Linimasa'}</span>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
