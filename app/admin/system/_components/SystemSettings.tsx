'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { supabase } from '@/lib/supabase';
import {
  CreditCard,
  Loader2,
  Plus,
  QrCode,
  Save,
  Search,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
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
import { compressImageFile } from '@/lib/image-crop';
import {
  ORDER_EXPIRY_HOUR_OPTIONS,
  resolveOrderExpiryHours,
  type PaymentAccountItem,
  type PaymentAccountType,
} from '@/lib/payment';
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
  const [uploadingQris, setUploadingQris] = useState(false);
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
      const cleanedAccounts = (config.paymentAccounts ?? []).filter(
        (acc) => acc.label.trim() && acc.accountNumber.trim()
      );
      const nextConfig: GlobalConfig = {
        ...config,
        paymentAccounts: cleanedAccounts,
        orderExpiryHours: resolveOrderExpiryHours(config),
      };
      const file = new Blob([JSON.stringify(nextConfig, null, 2)], {
        type: 'application/json',
      });
      const { error } = await supabase.storage
        .from('assets')
        .upload('global/config.json', file, {
          upsert: true,
          cacheControl: '300',
        });

      if (error) throw error;
      setConfig(nextConfig);
      void revalidatePublicContent('settings');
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

  const handleUploadQris = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Format file QRIS harus berupa gambar (PNG/JPG/WebP).');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Ukuran gambar QRIS maksimal 2 MB.');
      return;
    }
    setUploadingQris(true);
    try {
      let uploadBody: File | Blob = file;
      let ext = file.name.split('.').pop()?.toLowerCase() || 'png';
      let contentType: string | undefined = file.type || undefined;

      try {
        const compressed = await compressImageFile(file, {
          maxDimension: 1200,
          quality: 0.95,
          preferredFormat: file.type === 'image/png' ? 'png' : 'webp',
        });
        uploadBody = compressed.blob;
        ext = compressed.extension;
        contentType = compressed.contentType;
      } catch (err) {
        console.warn('QRIS compression fallback:', err);
      }

      const path = `global/qris-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('assets')
        .upload(path, uploadBody, { upsert: true, cacheControl: '3600', contentType });
      if (error) throw error;
      const { data: urlData } = supabase.storage.from('assets').getPublicUrl(path);
      setConfig((prev) => ({
        ...prev,
        qrisImageUrl: urlData.publicUrl,
        qrisLabel: prev.qrisLabel || 'QRIS Teater Dekik',
      }));
      toast.success('Gambar QRIS diunggah. Klik "Simpan Pengaturan" untuk menerapkan.');
    } catch (err: unknown) {
      toast.error(
        'Gagal mengunggah QRIS: ' + (err instanceof Error ? err.message : 'Coba lagi')
      );
    } finally {
      setUploadingQris(false);
    }
  };

  const addPaymentAccount = (type: PaymentAccountType = 'ewallet') => {
    const newItem: PaymentAccountItem = {
      id: `acc-${Date.now()}`,
      type,
      label: type === 'ewallet' ? 'GoPay' : 'Bank BCA',
      accountNumber: '',
      accountHolder: config.bankAccountHolder || 'Teater Dekik',
    };
    setConfig((prev) => ({
      ...prev,
      paymentAccounts: [...(prev.paymentAccounts ?? []), newItem],
    }));
  };

  const updatePaymentAccount = (id: string, patch: Partial<PaymentAccountItem>) => {
    setConfig((prev) => ({
      ...prev,
      paymentAccounts: (prev.paymentAccounts ?? []).map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const removePaymentAccount = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      paymentAccounts: (prev.paymentAccounts ?? []).filter((item) => item.id !== id),
    }));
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
      id: 'sys-qris',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'QRIS Statis',
      renderControl: (inputId) => (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {config.qrisImageUrl ? (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md border bg-white p-1">
                <Image
                  src={config.qrisImageUrl}
                  alt={config.qrisLabel || 'Preview QRIS'}
                  width={64}
                  height={64}
                  unoptimized
                  className="h-full w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-md border border-dashed text-muted-foreground">
                <QrCode className="h-6 w-6" />
              </div>
            )}

            <div className="flex-1 min-w-44 space-y-2">
              <Input
                id={inputId}
                type="text"
                placeholder="Label Merchant (cth: QRIS Teater Dekik)"
                value={config.qrisLabel || ''}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, qrisLabel: e.target.value }))
                }
              />
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex">
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      void handleUploadQris(file);
                      e.target.value = '';
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    asChild
                    disabled={uploadingQris}
                    className="cursor-pointer"
                  >
                    <span>
                      {uploadingQris ? (
                        <Loader2 className="animate-spin" />
                      ) : (
                        <Upload />
                      )}
                      {config.qrisImageUrl ? 'Ganti Gambar QRIS' : 'Unggah Gambar QRIS'}
                    </span>
                  </Button>
                </label>

                {config.qrisImageUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setConfig((prev) => ({ ...prev, qrisImageUrl: '' }))
                    }
                    className="text-destructive hover:text-destructive cursor-pointer"
                  >
                    <Trash2 />
                    Hapus QRIS
                  </Button>
                )}
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Opsional. Jika diisi, opsi pembayaran QRIS akan muncul di halaman checkout.
          </p>
        </div>
      ),
    },
    {
      id: 'sys-payment-accounts',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'Rekening / E-Wallet Tambahan',
      renderControl: (inputId) => {
        const extraAccounts = config.paymentAccounts ?? [];
        return (
          <div className="space-y-3" id={inputId}>
            {extraAccounts.length > 0 && (
              <div className="space-y-2">
                {extraAccounts.map((acc) => (
                  <div
                    key={acc.id}
                    className="grid grid-cols-1 gap-2 rounded-md border p-2.5 sm:grid-cols-[110px_1fr_1fr_1fr_auto]"
                  >
                    <Select
                      value={acc.type}
                      onValueChange={(val) =>
                        updatePaymentAccount(acc.id, {
                          type: val as PaymentAccountType,
                        })
                      }
                    >
                      <SelectTrigger aria-label="Tipe akun pembayaran">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="bank">Bank</SelectItem>
                        <SelectItem value="ewallet">E-Wallet</SelectItem>
                      </SelectContent>
                    </Select>
                    <Input
                      type="text"
                      placeholder={acc.type === 'ewallet' ? 'GoPay / DANA' : 'Bank BCA'}
                      aria-label="Nama bank atau e-wallet"
                      value={acc.label}
                      onChange={(e) =>
                        updatePaymentAccount(acc.id, { label: e.target.value })
                      }
                    />
                    <Input
                      type="text"
                      placeholder="Nomor rekening / HP"
                      aria-label="Nomor rekening atau e-wallet"
                      className="font-mono"
                      value={acc.accountNumber}
                      onChange={(e) =>
                        updatePaymentAccount(acc.id, { accountNumber: e.target.value })
                      }
                    />
                    <Input
                      type="text"
                      placeholder="Atas nama"
                      aria-label="Nama pemilik akun"
                      value={acc.accountHolder}
                      onChange={(e) =>
                        updatePaymentAccount(acc.id, { accountHolder: e.target.value })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Hapus akun ${acc.label || 'tambahan'}`}
                      onClick={() => removePaymentAccount(acc.id)}
                      className="text-destructive hover:text-destructive cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addPaymentAccount('bank')}
                className="cursor-pointer"
              >
                <Plus />
                Tambah Bank
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => addPaymentAccount('ewallet')}
                className="cursor-pointer"
              >
                <Plus />
                Tambah E-Wallet
              </Button>
            </div>
          </div>
        );
      },
    },
    {
      id: 'sys-order-expiry',
      category: 'bank',
      categoryLabel: 'Rekening',
      label: 'Batas Waktu Pembayaran',
      renderControl: (inputId) => (
        <div className="flex flex-wrap items-center gap-3">
          <Select
            value={String(resolveOrderExpiryHours(config))}
            onValueChange={(val) =>
              setConfig((prev) => ({ ...prev, orderExpiryHours: Number(val) }))
            }
          >
            <SelectTrigger id={inputId} className="w-40" aria-label="Batas waktu pembayaran">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {ORDER_EXPIRY_HOUR_OPTIONS.map((hours) => (
                <SelectItem key={hours} value={String(hours)}>
                  {hours} jam
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="text-xs text-muted-foreground">
            Berlaku untuk pesanan berbayar baru sebelum otomatis kedaluwarsa.
          </span>
        </div>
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
