import { describe, expect, it, vi, beforeAll, afterAll, afterEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { ConfirmAlertDialog } from './confirm-alert-dialog';
import { AnggotaAdd } from '@/app/admin/anggota/_components/anggota-add';
import { GuestAdd } from '@/app/admin/guests/_components/guest-add';
import { TicketsModal } from '@/app/admin/tickets/_components/tickets-modal';
import { EventsAdd } from '@/app/admin/events/_components/events-add';
import {
  MerchandiseModal,
  type MerchandiseItem,
} from '@/app/admin/merchandise/_components/merchandise-modal';
import {
  OrdersModal,
  type OrderDetail,
} from '@/app/admin/orders/_components/orders-modal';
import { SponsorFormModal } from '@/app/admin/_components/sponsor-form-modal';
import { QRScannerModal } from '@/app/components/QRScannerModal';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    storage: {
      from: () => ({
        upload: vi.fn().mockResolvedValue({ error: null }),
      }),
    },
  },
}));

vi.mock('html5-qrcode', () => ({
  Html5Qrcode: class MockHtml5Qrcode {
    isScanning = false;
    start = vi.fn().mockResolvedValue(undefined);
    stop = vi.fn().mockResolvedValue(undefined);
    clear = vi.fn();
  },
}));

const originalResizeObserver = globalThis.ResizeObserver;

beforeAll(() => {
  globalThis.ResizeObserver = class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver;
});

afterEach(() => {
  vi.clearAllMocks();
});

describe('Shadcn UI CRUD Modals & ConfirmAlertDialog', () => {
  it('ConfirmAlertDialog merender konfirmasi AlertDialog dan menjalankan onConfirm async', async () => {
    const onOpenChange = vi.fn();
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    render(
      <ConfirmAlertDialog
        open
        onOpenChange={onOpenChange}
        title="Hapus item ini?"
        description="Data tidak dapat dipulihkan."
        confirmLabel="Ya, Hapus"
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    expect(screen.getByText('Hapus item ini?')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /ya, hapus/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onOpenChange).toHaveBeenCalledWith(false);
    });
  });

  it('modal Anggota, Tamu, Tiket, dan Pementasan memakai struktur shadcn DialogHeader/DialogBody/DialogFooter', () => {
    render(
      <>
        <AnggotaAdd
          isOpen
          onClose={vi.fn()}
          editingMember={null}
          nameInput="Budi"
          setNameInput={vi.fn()}
          generationInput="16"
          setGenerationInput={vi.fn()}
          positionInput="Ketua Umum"
          setPositionInput={vi.fn()}
          previewUrl={null}
          cropFocus="center"
          setCropFocus={vi.fn()}
          hasNewFile={false}
          onFileChange={vi.fn()}
          onSave={vi.fn()}
          saving={false}
        />
        <GuestAdd
          isOpen
          onClose={vi.fn()}
          guestForm={{ name: '', whatsapp: '', category: '', gender: 'Laki-laki' }}
          setGuestForm={vi.fn()}
          formErrors={{ name: 'Nama tamu wajib diisi' }}
          handleSaveGuest={vi.fn()}
          editingGuest={null}
        />
        <TicketsModal
          isOpen
          onClose={vi.fn()}
          form={{
            name: 'VIP',
            price: 50000,
            quota: 40,
            available_quota: 40,
            max_per_order: 4,
            description: '',
            is_active: true,
            sort_order: 0,
          }}
          setForm={vi.fn()}
          isEditing={false}
          onSave={vi.fn()}
          saving={false}
        />
        <EventsAdd
          isOpen
          onClose={vi.fn()}
          eventForm={{
            title: 'Sandyakala',
            creator: 'Teater Dekik',
            director: 'Siti Aminah',
            status: 'upcoming',
            date: '2026-12-01T19:00',
            end_date: '',
            description: '',
            location: 'Gedung Kesenian',
            gmaps_url: '',
            youtube_url: '',
          }}
          setEventForm={vi.fn()}
          isEditing={false}
          onSave={vi.fn()}
        />
      </>
    );

    const headers = document.body.querySelectorAll('[data-slot="dialog-header"]');
    expect(headers).toHaveLength(4);
    headers.forEach((header) => {
      expect(header).toHaveClass('text-center');
    });
    expect(document.body.querySelectorAll('[data-slot="dialog-body"]')).toHaveLength(4);
    expect(document.body.querySelectorAll('[data-slot="dialog-footer"]')).toHaveLength(4);
    expect(document.body.querySelectorAll('[data-slot="dialog-close"]')).toHaveLength(0);
    expect(screen.getByText('Nama tamu wajib diisi')).toHaveClass('text-destructive');
  });

  it('MerchandiseModal mendukung penambahan varian kustom via input shadcn', () => {
    let state: MerchandiseItem = {
      name: 'Kaos',
      description: '',
      price: 85000,
      stock: 10,
      category: 'Kaos & Pakaian',
      image_url: '',
      image_urls: [],
      variants: ['M'],
      event_id: null,
      is_active: true,
      is_featured: false,
    };

    const setForm: React.Dispatch<React.SetStateAction<MerchandiseItem>> = vi.fn(
      (updater) => {
        state = typeof updater === 'function' ? updater(state) : updater;
      }
    );

    const { rerender } = render(
      <MerchandiseModal
        isOpen
        onClose={vi.fn()}
        form={state}
        setForm={setForm}
        isEditing={false}
        onSave={vi.fn()}
        saving={false}
        events={[]}
      />
    );

    const customInput = screen.getByPlaceholderText(/tambah varian kustom/i);
    fireEvent.change(customInput, { target: { value: 'Edisi Khusus' } });
    fireEvent.click(screen.getByRole('button', { name: /tambahkan varian/i }));

    rerender(
      <MerchandiseModal
        isOpen
        onClose={vi.fn()}
        form={state}
        setForm={setForm}
        isEditing={false}
        onSave={vi.fn()}
        saving={false}
        events={[]}
      />
    );

    expect(screen.getByText('Edisi Khusus')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-header"]')).toHaveClass('text-center');
    expect(document.body.querySelectorAll('[data-slot="dialog-close"]')).toHaveLength(0);
  });

  it('OrdersModal memakai AlertDialog shadcn (tanpa window.confirm) untuk konfirmasi lunas', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm');
    const onConfirmPaid = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    const order: OrderDetail = {
      id: 'ord-1',
      order_number: 'TD-001',
      event_id: 'ev-1',
      buyer_name: 'Siti',
      buyer_email: 'siti@example.com',
      buyer_phone: '081234567890',
      total_amount: 100000,
      payment_method: 'transfer',
      payment_status: 'pending',
      payment_proof_url: null,
      expires_at: '2026-12-01T00:00:00Z',
      paid_at: null,
      rejected_reason: null,
      created_at: '2026-11-28T00:00:00Z',
    };

    render(
      <OrdersModal
        isOpen
        onClose={onClose}
        order={order}
        onConfirmPaid={onConfirmPaid}
        onRejectOrder={vi.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /konfirmasi lunas/i }));

    expect(confirmSpy).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();

    const actionButtons = screen.getAllByRole('button', { name: /konfirmasi lunas/i });
    fireEvent.click(actionButtons[actionButtons.length - 1]);

    await waitFor(() => {
      expect(onConfirmPaid).toHaveBeenCalledWith('ord-1');
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('QRScannerModal memakai komponen shadcn Dialog responsif', () => {
    render(
      <QRScannerModal
        isOpen
        onClose={vi.fn()}
        onCheckIn={vi.fn().mockResolvedValue({ success: true, message: 'OK' })}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Pemindai E-Tiket QR')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-footer"]')).toBeInTheDocument();
  });

  it('SponsorFormModal memakai header terpusat tanpa tombol X serta footer Batal dan Simpan', () => {
    render(
      <SponsorFormModal
        open
        storagePrefix="global/sponsors"
        editingFileName={null}
        cacheBust={0}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Tambah Sponsor' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /close/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Batal' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Simpan' })).toBeInTheDocument();
  });
});
