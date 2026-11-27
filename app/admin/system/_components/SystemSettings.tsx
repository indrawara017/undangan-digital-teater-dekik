'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import {
  Settings,
  Save,
  Phone,
  CreditCard,
  Share2,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { AdminPageHeader } from '@/app/admin/_components';
import { DEFAULT_CONFIG, type GlobalConfig } from '@/lib/config';
import { revalidatePublicContent } from '@/lib/revalidate-client';

export function SystemSettings() {
  const [saving, setSaving] = useState(false);
  const [config, setConfig] = useState<GlobalConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const { data } = await supabase.storage
          .from('assets')
          .download('global/config.json');
        if (data) {
          const text = await data.text();
          setConfig((prev) => ({
            ...prev,
            ...(JSON.parse(text) as Partial<GlobalConfig>),
          }));
        }
      } catch (e) {
        console.error('Failed to parse config:', e);
      }
    };

    void loadConfig();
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

  type ModuleToggleKey =
    | 'showSynopsis'
    | 'showTicketPamflet'
    | 'showCast'
    | 'showLocationMap'
    | 'showRSVP'
    | 'showSponsors';

  const sectionToggles: Array<{ key: ModuleToggleKey; label: string }> = [
    { key: 'showSynopsis', label: 'Sinopsis Cerita' },
    { key: 'showTicketPamflet', label: 'Poster & E-Tiket' },
    { key: 'showCast', label: 'Daftar Pemeran (Cast)' },
    { key: 'showLocationMap', label: 'Waktu & Peta Lokasi' },
    { key: 'showRSVP', label: 'Konfirmasi Hadir (RSVP)' },
    { key: 'showSponsors', label: 'Sponsor & Mitra' },
  ];

  return (
    <div className="flex flex-col gap-5 pb-10">
      <AdminPageHeader
        icon={Settings}
        title="Pengaturan Sistem & Konfigurasi Tunggal"
        description="Kelola kontak resmi, rekening pembayaran tiket, media sosial, visibilitas modul, serta keamanan gate."
      />

      <Card>
        <CardContent className="flex flex-col gap-6 pt-5">
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Phone className="size-4 text-success" />
                    <h2 className="text-sm font-semibold text-foreground">
                      Kontak Resmi &amp; Helpdesk
                    </h2>
                  </div>
                  <span className="text-micro text-muted-foreground">
                    Digunakan di Footer, FAQ, &amp; Halaman Publik
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sys-wa">Nomor WhatsApp Admin / Helpdesk</Label>
                    <Input
                      id="sys-wa"
                      type="text"
                      placeholder="Contoh: 6281234567890 (awali 62)"
                      value={config.whatsapp || ''}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          whatsapp: e.target.value.replace(/[^0-9]/g, ''),
                        })
                      }
                    />
                    <p className="text-micro text-muted-foreground">
                      Format internasional tanpa tanda plus (+), contoh: 6281234567890
                    </p>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sys-email">Email Resmi Teater</Label>
                    <Input
                      id="sys-email"
                      type="email"
                      placeholder="teaterdekik@gmail.com"
                      value={config.email || ''}
                      onChange={(e) => setConfig({ ...config, email: e.target.value })}
                    />
                    <p className="text-micro text-muted-foreground">
                      Alamat surel untuk pertanyaan penonton dan narahubung kerja sama
                    </p>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <CreditCard className="size-4 text-primary-content" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Rekening Pembayaran Tiket (Manual Transfer)
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sys-bank">Nama Bank / E-Wallet</Label>
                    <Input
                      id="sys-bank"
                      type="text"
                      placeholder="Contoh: Bank BRI, Bank BCA"
                      value={config.bankName || ''}
                      onChange={(e) => setConfig({ ...config, bankName: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sys-acc-num">Nomor Rekening</Label>
                    <Input
                      id="sys-acc-num"
                      type="text"
                      placeholder="1234 5678 9012 3456"
                      value={config.bankAccountNumber || ''}
                      onChange={(e) =>
                        setConfig({ ...config, bankAccountNumber: e.target.value })
                      }
                      className="font-mono"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sys-acc-holder">Atas Nama (Pemilik Rekening)</Label>
                    <Input
                      id="sys-acc-holder"
                      type="text"
                      placeholder="Contoh: Teater Dekik"
                      value={config.bankAccountHolder || ''}
                      onChange={(e) =>
                        setConfig({ ...config, bankAccountHolder: e.target.value })
                      }
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <Share2 className="size-4 text-info" />
                  <h2 className="text-sm font-semibold text-foreground">
                    Media Sosial Resmi
                  </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="sys-ig">Instagram</Label>
                    <Input
                      id="sys-ig"
                      type="text"
                      placeholder="teaterdekik (tanpa @)"
                      value={config.instagram || ''}
                      onChange={(e) => setConfig({ ...config, instagram: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sys-yt">YouTube Channel</Label>
                    <Input
                      id="sys-yt"
                      type="text"
                      placeholder="https://youtube.com/@teaterdekik"
                      value={config.youtube || ''}
                      onChange={(e) => setConfig({ ...config, youtube: e.target.value })}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="sys-tt">TikTok</Label>
                    <Input
                      id="sys-tt"
                      type="text"
                      placeholder="teaterdekik (tanpa @)"
                      value={config.tiktok || ''}
                      onChange={(e) => setConfig({ ...config, tiktok: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Visibilitas Modul Undangan Tamu
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {sectionToggles.map((item) => {
                    const isEnabled = config[item.key] !== false;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center justify-between gap-3 p-3.5 rounded-lg border bg-muted/20"
                      >
                        <Label htmlFor={`toggle-${item.key}`} className="text-xs font-medium cursor-pointer">
                          {item.label}
                        </Label>
                        <Switch
                          id={`toggle-${item.key}`}
                          checked={isEnabled}
                          onCheckedChange={(checked) =>
                            setConfig((prev) => ({ ...prev, [item.key]: checked }))
                          }
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              <Separator />

              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {config.allowLegacyTickets !== false ? (
                    <ShieldAlert className="size-4 text-warning" />
                  ) : (
                    <ShieldCheck className="size-4 text-success" />
                  )}
                  <h2 className="text-sm font-semibold text-foreground">
                    Keamanan Tiket &amp; Mode Validasi Gate
                  </h2>
                </div>

                <div className="rounded-lg border bg-muted/25 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-semibold text-foreground">
                        Toleransi Tiket Format Lama (Legacy Fallback)
                      </span>
                      <Badge
                        variant="outline"
                        className={
                          config.allowLegacyTickets !== false
                            ? 'border-warning-border bg-warning-soft text-warning'
                            : 'border-success-border bg-success-soft text-success'
                        }
                      >
                        {config.allowLegacyTickets !== false
                          ? 'Mode Transisi Aktif'
                          : 'Strict Mode (Ketat)'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                      {config.allowLegacyTickets !== false
                        ? 'Tiket lama (tanpa tanda tangan digital) masih diizinkan check-in dengan peringatan "Format Legacy". Matikan sakelar ini menjelang hari-H pementasan untuk menutup celah pemalsuan tiket.'
                        : 'Mode ketat aktif. Hanya QR bertanda tangan kriptografis resmi yang diizinkan masuk. Seluruh format lama ditolak otomatis oleh server.'}
                    </p>
                  </div>

                  <Switch
                    aria-label="Toggle toleransi tiket format lama"
                    checked={config.allowLegacyTickets !== false}
                    onCheckedChange={(checked) =>
                      setConfig((prev) => ({
                        ...prev,
                        allowLegacyTickets: checked,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="flex justify-end pt-3 border-t">
                <Button
                  type="button"
                  onClick={saveConfig}
                  disabled={saving}
                  className="w-full sm:w-auto cursor-pointer"
                >
                  <Save />
                  <span>{saving ? 'Menyimpan...' : 'Simpan Pengaturan'}</span>
                </Button>
              </div>
        </CardContent>
      </Card>
    </div>
  );
}
