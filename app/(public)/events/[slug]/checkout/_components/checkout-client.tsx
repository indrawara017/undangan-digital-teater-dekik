'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, CreditCard, Minus, Plus, QrCode, Loader2, ShieldCheck, Smartphone } from 'lucide-react';
import { getEventSlug } from '@/lib/assets';
import {
  clearCheckoutDraft,
  loadCheckoutDraft,
  saveCheckoutDraft,
  saveLastOrderNumber,
} from '@/lib/client-storage';
import type { GlobalConfig } from '@/lib/config';
import {
  getAvailablePaymentMethods,
  resolveOrderExpiryHours,
  type SelectablePaymentMethodId,
} from '@/lib/payment';
import type { EventItem, TicketTierItem } from '@/lib/types';

interface CheckoutClientProps {
  event: EventItem;
  tiers: TicketTierItem[];
  config?: GlobalConfig;
}

function formatPrice(price: number) {
  if (!price || price === 0) return 'Gratis';
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(price);
}

const METHOD_ICONS: Record<SelectablePaymentMethodId, typeof CreditCard> = {
  qris: QrCode,
  manual_transfer: CreditCard,
  ewallet: Smartphone,
};

export function CheckoutClient({ event, tiers, config }: CheckoutClientProps) {
  const router = useRouter();
  const paymentOptions = getAvailablePaymentMethods(config);
  const expiryHours = resolveOrderExpiryHours(config);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<SelectablePaymentMethodId>(
    () => paymentOptions[0]?.id ?? 'manual_transfer'
  );
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const init: Record<string, number> = {};
    tiers.forEach(t => { init[t.id] = 0; });
    return init;
  });
  const [buyerName, setBuyerName] = useState('');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState('');
  const [sameAsBuyer, setSameAsBuyer] = useState(false);
  const [attendeeNames, setAttendeeNames] = useState<Record<string, string[]>>(() => {
    const init: Record<string, string[]> = {};
    tiers.forEach(t => { init[t.id] = []; });
    return init;
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const draftHydratedRef = useRef(false);

  const firstSelectedTierId = tiers.find((t) => (quantities[t.id] || 0) > 0)?.id ?? null;

  // Pulihkan draf form sementara dari sessionStorage bila tersedia
  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      const draft = loadCheckoutDraft(event.id);
      if (draft) {
        if (draft.quantities && typeof draft.quantities === 'object') {
          const restoredQty: Record<string, number> = {};
          const restoredNames: Record<string, string[]> = {};
          for (const tier of tiers) {
            const rawQty = Number(draft.quantities[tier.id] ?? 0);
            const maxAllowed = Math.min(tier.max_per_order, tier.available_quota);
            const clampedQty = Number.isFinite(rawQty)
              ? Math.max(0, Math.min(Math.floor(rawQty), maxAllowed))
              : 0;
            restoredQty[tier.id] = clampedQty;
            const savedList = Array.isArray(draft.attendeeNames?.[tier.id])
              ? draft.attendeeNames[tier.id]
              : [];
            restoredNames[tier.id] = Array.from({ length: clampedQty }, (_, idx) =>
              typeof savedList[idx] === 'string' ? savedList[idx] : '',
            );
          }
          setQuantities(restoredQty);
          setAttendeeNames(restoredNames);
        }
        if (typeof draft.buyerName === 'string') setBuyerName(draft.buyerName);
        if (typeof draft.buyerPhone === 'string') setBuyerPhone(draft.buyerPhone);
        if (typeof draft.buyerEmail === 'string') setBuyerEmail(draft.buyerEmail);
        if (typeof draft.sameAsBuyer === 'boolean') setSameAsBuyer(draft.sameAsBuyer);
        if (
          typeof draft.selectedPaymentMethod === 'string' &&
          paymentOptions.some((opt) => opt.id === draft.selectedPaymentMethod)
        ) {
          setSelectedPaymentMethod(draft.selectedPaymentMethod as SelectablePaymentMethodId);
        }
      }
      draftHydratedRef.current = true;
    });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event.id]);

  // Simpan draf form sementara di sessionStorage setiap kali input berubah
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    saveCheckoutDraft(event.id, {
      quantities,
      buyerName,
      buyerPhone,
      buyerEmail,
      attendeeNames,
      selectedPaymentMethod,
      sameAsBuyer,
    });
  }, [
    event.id,
    quantities,
    buyerName,
    buyerPhone,
    buyerEmail,
    attendeeNames,
    selectedPaymentMethod,
    sameAsBuyer,
  ]);

  const handleBuyerNameChange = (nextName: string) => {
    setBuyerName(nextName);
    if (sameAsBuyer && firstSelectedTierId) {
      setAttendeeNames((prev) => {
        const names = [...(prev[firstSelectedTierId] || [])];
        if (names.length > 0) {
          names[0] = nextName;
          return { ...prev, [firstSelectedTierId]: names };
        }
        return prev;
      });
    }
  };

  const handleToggleSameAsBuyer = (checked: boolean) => {
    setSameAsBuyer(checked);
    if (checked && firstSelectedTierId) {
      setAttendeeNames((prev) => {
        const names = [...(prev[firstSelectedTierId] || [])];
        if (names.length > 0) {
          names[0] = buyerName;
          return { ...prev, [firstSelectedTierId]: names };
        }
        return prev;
      });
    }
  };

  const totalTickets = Object.values(quantities).reduce((a, b) => a + b, 0);
  const totalAmount = tiers.reduce((sum, tier) => sum + (quantities[tier.id] || 0) * tier.price, 0);

  const updateQuantity = (tierId: string, delta: number) => {
    const tier = tiers.find(t => t.id === tierId);
    if (!tier) return;
    const current = quantities[tierId] || 0;
    const next = Math.max(0, Math.min(current + delta, Math.min(tier.max_per_order, tier.available_quota)));
    setQuantities(prev => ({ ...prev, [tierId]: next }));

    // Adjust attendee names array
    setAttendeeNames(prev => {
      const names = [...(prev[tierId] || [])];
      if (next > names.length) {
        const shouldPrefillFirst =
          sameAsBuyer &&
          names.length === 0 &&
          (!firstSelectedTierId || firstSelectedTierId === tierId);
        while (names.length < next) {
          names.push(shouldPrefillFirst && names.length === 0 ? buyerName : '');
        }
      } else {
        names.length = next;
      }
      return { ...prev, [tierId]: names };
    });
  };

  const updateAttendeeName = (tierId: string, idx: number, name: string) => {
    setAttendeeNames(prev => {
      const names = [...(prev[tierId] || [])];
      names[idx] = name;
      return { ...prev, [tierId]: names };
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (totalTickets === 0) return setError('Pilih minimal 1 tiket.');
    if (!buyerName.trim()) return setError('Nama pembeli harus diisi.');
    if (!buyerPhone.trim()) return setError('Nomor WhatsApp harus diisi.');

    const items: Array<{ tierId: string; attendees: string[] }> = [];

    for (const tier of tiers) {
      const qty = quantities[tier.id] || 0;
      if (qty === 0) continue;
      const tierAttendees: string[] = [];
      for (let i = 0; i < qty; i++) {
        const attendee = attendeeNames[tier.id]?.[i]?.trim();
        if (!attendee) {
          return setError(`Nama pemegang tiket ${tier.name} #${i + 1} harus diisi.`);
        }
        tierAttendees.push(attendee);
      }
      items.push({ tierId: tier.id, attendees: tierAttendees });
    }

    setSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          eventId: event.id,
          buyerName: buyerName.trim(),
          buyerPhone: buyerPhone.trim(),
          buyerEmail: buyerEmail.trim() || undefined,
          paymentMethod: totalAmount === 0 ? 'free_ticket' : selectedPaymentMethod,
          items,
        }),
      });

      const json = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        orderNumber?: string;
        error?: string;
      };

      if (!res.ok || !json.success || !json.orderNumber) {
        throw new Error(json.error || 'Gagal memproses pesanan.');
      }

      clearCheckoutDraft(event.id);
      saveLastOrderNumber(json.orderNumber);
      router.push(`/orders/${json.orderNumber}`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Terjadi kesalahan. Coba lagi.');
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh pt-24 sm:pt-28 pb-32 lg:pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {/* Back */}
        <Link
          href={`/events/${getEventSlug(event)}`}
          className="inline-flex items-center gap-2 text-sm text-content-subtle hover:text-content transition-colors mb-6 sm:mb-8"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Detail Event
        </Link>

        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="text-center lg:text-left mb-6 sm:mb-8 space-y-4">
            <div>
              <h1 className="font-cinzel text-2xl sm:text-3xl font-bold text-content tracking-tight">
                Pesan Tiket
              </h1>
              <p className="text-content-subtle text-sm mt-1">{event.title}</p>
            </div>

            {/* Indikator Alur Bertahap Satu Halaman */}
            <ol
              aria-label="Tahapan pemesanan tiket"
              className="grid grid-cols-3 gap-2 text-xs"
            >
              {[
                { num: 1, label: 'Pilih Tiket', done: totalTickets > 0 },
                {
                  num: 2,
                  label: 'Data Pembeli',
                  done: Boolean(buyerName.trim() && buyerPhone.trim()),
                },
                {
                  num: 3,
                  label: totalAmount === 0 && totalTickets > 0 ? 'Konfirmasi' : 'Pembayaran',
                  done: totalTickets > 0 && Boolean(buyerName.trim() && buyerPhone.trim()),
                },
              ].map((step) => (
                <li
                  key={step.num}
                  className={`flex items-center justify-center lg:justify-start gap-2 rounded-compact border px-2.5 py-2 transition-colors ${
                    step.done
                      ? 'border-success-border bg-success-soft text-success'
                      : 'border-line-subtle bg-glass-subtle text-content-muted'
                  }`}
                >
                  <span className="inline-flex size-5 items-center justify-center rounded-full border border-current text-[11px] font-bold shrink-0">
                    {step.num}
                  </span>
                  <span className="truncate font-medium">{step.label}</span>
                </li>
              ))}
            </ol>
          </div>

          <form
            id="checkout-order-form"
            onSubmit={handleSubmit}
            className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 lg:gap-8 items-start"
          >
            <div className="flex flex-col gap-6 min-w-0">
            {/* Ticket Selection */}
            <div className="mac-glass rounded-panel p-5 sm:p-6">
              <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                Pilih Tiket
              </h2>
              <div className="flex flex-col gap-3">
                {tiers.map((tier) => {
                  const qty = quantities[tier.id] || 0;
                  const soldOut = tier.available_quota <= 0;
                  return (
                    <div
                      key={tier.id}
                      className={`rounded-control border p-4 transition-all ${
                        qty > 0 ? 'border-line-strong bg-glass' : 'border-line-subtle'
                      } ${soldOut ? 'opacity-50' : ''}`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          <p className="text-sm text-content font-medium">{tier.name}</p>
                          {tier.description && (
                            <p className="text-xs text-content-subtle mt-0.5">{tier.description}</p>
                          )}
                          <p className="text-sm text-content font-semibold mt-1">{formatPrice(tier.price)}</p>
                          <p className="text-nano text-content-subtle mt-0.5">
                            Sisa {tier.available_quota} tiket
                          </p>
                        </div>
                        {!soldOut && (
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              aria-label={`Kurangi tiket ${tier.name}`}
                              onClick={() => updateQuantity(tier.id, -1)}
                              disabled={qty === 0}
                              className="w-8 h-8 rounded-compact mac-control-surface flex items-center justify-center text-content disabled:opacity-30 hover:bg-glass-hover transition-all cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-content font-semibold text-sm w-6 text-center">
                              {qty}
                            </span>
                            <button
                              type="button"
                              aria-label={`Tambah tiket ${tier.name}`}
                              onClick={() => updateQuantity(tier.id, 1)}
                              disabled={qty >= Math.min(tier.max_per_order, tier.available_quota)}
                              className="w-8 h-8 rounded-compact mac-control-surface flex items-center justify-center text-content disabled:opacity-30 hover:bg-glass-hover transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        {soldOut && (
                          <span className="text-nano text-danger uppercase tracking-wider font-medium shrink-0">
                            Habis
                          </span>
                        )}
                      </div>

                      {/* Attendee Name Inputs */}
                      {qty > 0 && (
                        <div className="mt-3 pt-3 border-t border-line-subtle flex flex-col gap-2">
                          {Array.from({ length: qty }).map((_, i) => (
                            <input
                              key={i}
                              type="text"
                              placeholder={`Nama pemegang tiket #${i + 1}`}
                              value={attendeeNames[tier.id]?.[i] || ''}
                              onChange={(e) => updateAttendeeName(tier.id, i, e.target.value)}
                              className="w-full px-3 py-2 rounded-compact mac-control-surface text-sm text-content placeholder:text-content-subtle focus:outline-none focus:border-line-strong transition-colors"
                              required
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Buyer Info */}
            <div className="mac-glass rounded-panel p-5 sm:p-6">
              <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                Informasi Pembeli
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="text-xs text-content-subtle mb-1 block">Nama Lengkap *</label>
                  <input
                    type="text"
                    value={buyerName}
                    onChange={e => handleBuyerNameChange(e.target.value)}
                    placeholder="Masukkan nama lengkap"
                    className="w-full px-3.5 py-2.5 rounded-compact mac-control-surface text-sm text-content placeholder:text-content-subtle focus:outline-none focus:border-line-strong transition-colors"
                    required
                  />
                  {totalTickets > 0 && (
                    <label className="mt-2.5 inline-flex items-center gap-2 text-xs text-content-secondary cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={sameAsBuyer}
                        onChange={(e) => handleToggleSameAsBuyer(e.target.checked)}
                        className="size-4 rounded border-line-strong accent-primary cursor-pointer"
                      />
                      <span>Sama dengan data pemesan (salin ke peserta tiket pertama)</span>
                    </label>
                  )}
                </div>
                <div>
                  <label className="text-xs text-content-subtle mb-1 block">Nomor WhatsApp *</label>
                  <input
                    type="tel"
                    value={buyerPhone}
                    onChange={e => setBuyerPhone(e.target.value)}
                    placeholder="Contoh: 6281234567890"
                    className="w-full px-3.5 py-2.5 rounded-compact mac-control-surface text-sm text-content placeholder:text-content-subtle focus:outline-none focus:border-line-strong transition-colors"
                    required
                  />
                </div>
                <div>
                  <label className="text-xs text-content-subtle mb-1 block">Email (opsional)</label>
                  <input
                    type="email"
                    value={buyerEmail}
                    onChange={e => setBuyerEmail(e.target.value)}
                    placeholder="email@contoh.com"
                    className="w-full px-3.5 py-2.5 rounded-compact mac-control-surface text-sm text-content placeholder:text-content-subtle focus:outline-none focus:border-line-strong transition-colors"
                  />
                </div>
              </div>
            </div>

            {/* Payment Method (Paid Orders) */}
            {totalTickets > 0 && totalAmount > 0 && (
              <div className="mac-glass rounded-panel p-5 sm:p-6">
                <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                  Metode Pembayaran
                </h2>
                <div className="grid grid-cols-1 gap-2.5">
                  {paymentOptions.map((option) => {
                    const Icon = METHOD_ICONS[option.id];
                    const isSelected = selectedPaymentMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedPaymentMethod(option.id)}
                        aria-pressed={isSelected}
                        className={`flex items-start gap-3 p-3.5 rounded-control border text-left transition-all cursor-pointer ${
                          isSelected
                            ? 'border-line-strong bg-surface-elevated shadow-control'
                            : 'border-line-subtle mac-glass-subtle hover:border-line-strong'
                        }`}
                      >
                        <div className="mt-0.5 p-2 rounded-compact bg-surface text-content shrink-0">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold text-content">
                              {option.label}
                            </span>
                            {option.badge && (
                              <span className="text-nano px-2 py-0.5 rounded-full bg-surface text-content-muted border border-line-subtle">
                                {option.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-content-subtle mt-0.5">
                            {option.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            </div>

            {/* Sticky Desktop Summary Sidebar */}
            <aside className="flex flex-col gap-4 lg:sticky lg:top-24 min-w-0">
              <div className="mac-glass rounded-panel p-5 sm:p-6">
                <h2 className="text-xs font-semibold text-content-secondary uppercase tracking-widest mb-4">
                  Ringkasan Pesanan
                </h2>
                {totalTickets === 0 ? (
                  <p className="text-xs text-content-subtle leading-relaxed">
                    Pilih minimal satu kategori tiket untuk melihat rincian total pembayaran.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {tiers.map(tier => {
                      const qty = quantities[tier.id] || 0;
                      if (qty === 0) return null;
                      return (
                        <div key={tier.id} className="flex justify-between gap-2 text-sm">
                          <span className="text-content-muted truncate">{tier.name} × {qty}</span>
                          <span className="text-content font-medium shrink-0">{formatPrice(tier.price * qty)}</span>
                        </div>
                      );
                    })}
                    <div className="border-t border-line-subtle pt-2.5 mt-1 flex justify-between text-sm">
                      <span className="text-content font-semibold">Total ({totalTickets} tiket)</span>
                      <span className="text-content font-bold text-base">{formatPrice(totalAmount)}</span>
                    </div>
                    {totalAmount === 0 && (
                      <div className="mt-2 flex items-center gap-2 p-3 rounded-control bg-success-soft border border-success-border text-success text-xs font-medium">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        Tiket Gratis — E-Tiket QR langsung terbit setelah konfirmasi pesanan.
                      </div>
                    )}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="mt-4 p-3 rounded-control bg-danger-soft border border-danger-border text-danger text-sm text-center"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting || totalTickets === 0}
                  className="mt-4 flex items-center justify-center gap-2 w-full min-h-11 px-5 py-3.5 rounded-control bg-inverse text-inverse-foreground text-sm font-semibold hover:bg-inverse-hover transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-control"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Memproses...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="w-4 h-4" />
                      {totalTickets > 0 && totalAmount === 0
                        ? 'Terbitkan Tiket Gratis'
                        : `Konfirmasi Pesanan — ${formatPrice(totalAmount)}`}
                    </>
                  )}
                </button>

                <p className="mt-3 text-nano text-content-subtle text-center leading-relaxed">
                  Dengan menekan tombol di atas, Anda menyetujui syarat dan ketentuan pembelian tiket.{' '}
                  {totalTickets > 0 && totalAmount === 0
                    ? 'Tiket gratis akan langsung aktif tanpa perlu unggah bukti transfer.'
                    : `Pesanan akan kedaluwarsa dalam ${expiryHours} jam jika belum melakukan pembayaran.`}
                </p>
              </div>
            </aside>
          </form>
        </motion.div>
      </div>

      {/* Sticky Mobile Total Bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-page/95 backdrop-blur-md px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] lg:hidden">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-content-subtle">
              Total {totalTickets > 0 ? `(${totalTickets} tiket)` : ''}
            </p>
            <p className="text-base font-bold text-content truncate tabular-nums">
              {totalTickets > 0 ? formatPrice(totalAmount) : 'Rp 0'}
            </p>
          </div>
          <button
            type="submit"
            form="checkout-order-form"
            disabled={submitting || totalTickets === 0}
            className="min-h-11 px-5 py-2.5 rounded-control bg-inverse text-inverse-foreground text-xs sm:text-sm font-semibold hover:bg-inverse-hover disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 shadow-control"
          >
            {submitting
              ? 'Memproses...'
              : totalTickets > 0 && totalAmount === 0
                ? 'Terbitkan Tiket'
                : 'Lanjut Bayar'}
          </button>
        </div>
      </div>
    </div>
  );
}
