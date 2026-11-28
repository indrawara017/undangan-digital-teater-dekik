'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  CreditCard,
  Loader2,
  Save,
  Search,
  ShieldCheck,
  Sliders,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  AdminEmptyState,
  AdminSearchInput,
  AdminStatStrip,
} from '@/app/admin/_components';
import { DEFAULT_CONFIG, type GlobalConfig } from '@/lib/config';
import { revalidatePublicContent } from '@/lib/revalidate-client';

type SettingCategory = 'contact' | 'bank' | 'social' | 'modules' | 'security';

type ModuleToggleKey =
  | 'showSynopsis'
  | 'showTicketPamflet'
  | 'showCast'
  | 'showLocationMap'
  | 'showRSVP'
  | 'showSponsors';

const MODULE_TOGGLES: Array<{ key: ModuleToggleKey; label: string }> = [
  { key: 'showSynopsis', label: 'Sinopsis Cerita' },
  { key: 'showTicketPamflet', label: 'Poster & E-Tiket' },
  { key: 'showCast', label: 'Daftar Pemeran (Cast)' },
  { key: 'showLocationMap', label: 'Waktu & Peta Lokasi' },
  { key: 'showRSVP', label: 'Konfirmasi Hadir (RSVP)' },
  { key: 'showSponsors', label: 'Sponsor & Mitra' },
];

interface SettingRowDefinition {
  id: string;
  category: SettingCategory;
  categoryLabel: string;
  label: string;
  renderControl: (inputId: string) => React.ReactNode;
}

export function SystemSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<GlobalConfig>(DEFAULT_CONFIG);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | SettingCategory>('all');

  useEffect(() => {
    let active = true;
    const loadConfig = async () => {
      try {
        const { data } = await supabase.storage
          .from('assets')
          .download('global/config.json');
        if (!active) return;
        if (data) {
          const text = await data.text();
          setConfig((prev) => ({
            ...prev,
            ...(JSON.parse(text) as Partial<GlobalConfig>),
          }));
        }
      } catch (e) {
        console.error('Failed to parse config:', e);
      } finally {
        if (active) setLoading(false);
      }
    };

    void loadConfig();
    return () => {
      active = false;
    };
  }, []);

  const saveConfig = async () => {
    setSaving(true);
    try {
      const file = new Blob([JSON.stringify(config, null, 2)], {
        type: 'application/json',
      });
      const { error } = await supabase.storage
        .from('assets')
        .upload('global/config.json', file, {
          upsert: true,
          cacheControl: '300',
        });

      if (error) throw error;
      void revalidatePublicContent();
      toast.success('Pengaturan sistem berhasil disimpan!');
    } catch (err: unknown) {
      toast.error(
        'Gagal menyimpan pengaturan: ' +
          (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setSaving(false);
    }
  };

  const settingRows: SettingRowDefinition[] = [
    {
      id: 'sys-wa',
      category: 'contact',
      categoryLabel: 'Kontak',
      label: 'WhatsApp Admin / Helpdesk',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="6281234567890"
          value={config.whatsapp || ''}
          onChange={(e) =>
            setConfig((prev) => ({
              ...prev,
              whatsapp: e.target.value.replace(/[^0-9]/g, ''),
            }))
          }
        />
      ),
    },
    {
      id: 'sys-email',
      category: 'contact',
      categoryLabel: 'Kontak',
      label: 'Email Resmi Teater',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="email"
          placeholder="teaterdekik@gmail.com"
          value={config.email || ''}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, email: e.target.value }))
          }
        />
      ),
    },
    {
      id: 'sys-bank',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'Nama Bank / E-Wallet',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="Bank BRI"
          value={config.bankName || ''}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, bankName: e.target.value }))
          }
        />
      ),
    },
    {
      id: 'sys-acc-num',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'Nomor Rekening Transfer',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="1234 5678 9012 3456"
          value={config.bankAccountNumber || ''}
          onChange={(e) =>
            setConfig((prev) => ({
              ...prev,
              bankAccountNumber: e.target.value,
            }))
          }
          className="font-mono"
        />
      ),
    },
    {
      id: 'sys-acc-holder',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'Atas Nama Pemilik Rekening',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="Teater Dekik"
          value={config.bankAccountHolder || ''}
          onChange={(e) =>
            setConfig((prev) => ({
              ...prev,
              bankAccountHolder: e.target.value,
            }))
          }
        />
      ),
    },
    {
      id: 'sys-ig',
      category: 'social',
      categoryLabel: 'Media Sosial',
      label: 'Instagram',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="teater_dekik"
          value={config.instagram || ''}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, instagram: e.target.value }))
          }
        />
      ),
    },
    {
      id: 'sys-yt',
      category: 'social',
      categoryLabel: 'Media Sosial',
      label: 'YouTube Channel',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="https://youtube.com/@teaterdekik"
          value={config.youtube || ''}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, youtube: e.target.value }))
          }
        />
      ),
    },
    {
      id: 'sys-tt',
      category: 'social',
      categoryLabel: 'Media Sosial',
      label: 'TikTok',
      renderControl: (inputId) => (
        <Input
          id={inputId}
          type="text"
          placeholder="teaterdekik"
          value={config.tiktok || ''}
          onChange={(e) =>
            setConfig((prev) => ({ ...prev, tiktok: e.target.value }))
          }
        />
      ),
    },
    ...MODULE_TOGGLES.map(
      (item): SettingRowDefinition => ({
        id: `toggle-${item.key}`,
        category: 'modules',
        categoryLabel: 'Modul Undangan',
        label: item.label,
        renderControl: (inputId) => {
          const isEnabled = config[item.key] !== false;
          return (
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs text-muted-foreground">
                {isEnabled
                  ? item.key === 'showSponsors'
                    ? 'Ditampilkan di beranda & undangan'
                    : 'Ditampilkan di undangan'
                  : 'Disembunyikan'}
              </span>
              <Switch
                id={inputId}
                checked={isEnabled}
                onCheckedChange={(checked) =>
                  setConfig((prev) => ({ ...prev, [item.key]: checked }))
                }
              />
            </div>
          );
        },
      }),
    ),
    {
      id: 'sys-legacy-tickets',
      category: 'security',
      categoryLabel: 'Keamanan Gate',
      label: 'Toleransi Tiket Format Lama',
      renderControl: (inputId) => {
        const allowLegacy = config.allowLegacyTickets !== false;
        return (
          <div className="flex items-center justify-between gap-3">
            <Badge
              variant="outline"
              className={
                allowLegacy
                  ? 'border-warning-border bg-warning-soft text-warning'
                  : 'border-success-border bg-success-soft text-success'
              }
            >
              {allowLegacy ? 'Mode Transisi Aktif' : 'Strict Mode (Ketat)'}
            </Badge>
            <Switch
              id={inputId}
              aria-label="Toggle toleransi tiket format lama"
              checked={allowLegacy}
              onCheckedChange={(checked) =>
                setConfig((prev) => ({
                  ...prev,
                  allowLegacyTickets: checked,
                }))
              }
            />
          </div>
        );
      },
    },
  ];

  const q = searchQuery.toLowerCase().trim();
  const filteredRows = settingRows.filter((row) => {
    if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
    if (!q) return true;
    return (
      row.label.toLowerCase().includes(q) ||
      row.categoryLabel.toLowerCase().includes(q)
    );
  });

  const filledFieldsCount = [
    config.whatsapp,
    config.email,
    config.bankName,
    config.bankAccountNumber,
    config.bankAccountHolder,
    config.instagram,
    config.youtube,
    config.tiktok,
  ].filter((value) => Boolean(value?.trim())).length;

  const enabledModulesCount = MODULE_TOGGLES.filter(
    (item) => config[item.key] !== false
  ).length;

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip
        ariaLabel="Statistik Sistem"
        items={[
          { label: 'Profil & Rekening', value: `${filledFieldsCount}/8`, icon: CreditCard },
          {
            label: 'Modul Aktif',
            value: `${enabledModulesCount}/${MODULE_TOGGLES.length}`,
            icon: Sliders,
          },
          {
            label: 'Validasi Gate',
            value: config.allowLegacyTickets !== false ? 'Transisi' : 'Strict',
            icon: ShieldCheck,
          },
        ]}
      />

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Cari pengaturan kontak, rekening, sosmed, atau modul..."
          ariaLabel="Cari pengaturan sistem"
          clearLabel="Hapus pencarian pengaturan"
        />

        <div className="flex items-center gap-2">
          <Select
            value={categoryFilter}
            onValueChange={(val) =>
              setCategoryFilter(val as 'all' | SettingCategory)
            }
          >
            <SelectTrigger
              className="flex-1 sm:w-48"
              aria-label="Filter kategori pengaturan"
            >
              <SelectValue placeholder="Semua Kategori" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Semua Kategori</SelectItem>
              <SelectItem value="contact">Kontak</SelectItem>
              <SelectItem value="bank">Rekening</SelectItem>
              <SelectItem value="social">Media Sosial</SelectItem>
              <SelectItem value="modules">Modul Undangan</SelectItem>
              <SelectItem value="security">Keamanan Gate</SelectItem>
            </SelectContent>
          </Select>

          <Button
            type="button"
            onClick={saveConfig}
            disabled={saving}
            className="shrink-0 cursor-pointer"
          >
            {saving ? <Loader2 className="animate-spin" /> : <Save />}
            <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden py-0">
        {loading ? (
          <p className="p-8 text-xs text-muted-foreground text-center">
            Memuat konfigurasi sistem...
          </p>
        ) : filteredRows.length === 0 ? (
          <div className="p-4 sm:p-6">
            <AdminEmptyState
              icon={Search}
              title="Pengaturan Tidak Ditemukan"
              description={`Tidak ada pengaturan yang cocok dengan "${searchQuery}".`}
              actionLabel="Reset Filter"
              onAction={() => {
                setSearchQuery('');
                setCategoryFilter('all');
              }}
            />
          </div>
        ) : (
          <>
            <div className="hidden md:block">
              <Table>
                <TableHeader className="bg-muted/50">
                  <TableRow>
                    <TableHead className="px-5 w-44 text-micro uppercase tracking-wider">
                      Kategori
                    </TableHead>
                    <TableHead className="px-5 w-64 text-micro uppercase tracking-wider">
                      Pengaturan
                    </TableHead>
                    <TableHead className="px-5 text-micro uppercase tracking-wider">
                      Nilai / Konfigurasi
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="px-5 py-3.5">
                        <Badge variant="outline">{row.categoryLabel}</Badge>
                      </TableCell>
                      <TableCell className="px-5 py-3.5">
                        <Label htmlFor={row.id} className="font-medium text-foreground">
                          {row.label}
                        </Label>
                      </TableCell>
                      <TableCell className="px-5 py-3.5">
                        {row.renderControl(row.id)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="md:hidden divide-y">
              {filteredRows.map((row) => {
                const mobileInputId = `${row.id}-mobile`;
                return (
                  <div key={row.id} className="p-4 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor={mobileInputId} className="text-sm font-medium text-foreground">
                        {row.label}
                      </Label>
                      <Badge variant="outline" className="text-[11px] shrink-0">
                        {row.categoryLabel}
                      </Badge>
                    </div>
                    {row.renderControl(mobileInputId)}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
