import { describe, expect, it, vi, beforeAll, afterAll } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { EventsAdd, type EventFormState } from './events-add';

const originalResizeObserver = globalThis.ResizeObserver;
const originalScrollIntoView = Element.prototype.scrollIntoView;

beforeAll(() => {
  globalThis.ResizeObserver = class MockResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  Element.prototype.scrollIntoView = vi.fn();
});

afterAll(() => {
  globalThis.ResizeObserver = originalResizeObserver;
  Element.prototype.scrollIntoView = originalScrollIntoView;
});

function EventsAddHarness({
  initialForm,
  isEditing,
  onSave = vi.fn((e: React.FormEvent) => e.preventDefault()),
}: {
  initialForm: EventFormState;
  isEditing: boolean;
  onSave?: (e: React.FormEvent) => void;
}) {
  const [form, setForm] = React.useState(initialForm);
  return (
    <EventsAdd
      isOpen
      onClose={vi.fn()}
      eventForm={form}
      setEventForm={setForm}
      isEditing={isEditing}
      onSave={onSave}
    />
  );
}

describe('EventsAdd & DatePickerTime (Create & Edit Pementasan)', () => {
  it('merender seluruh field wajib termasuk dropdown Status Pementasan dan dropdown langsung jam/menit 24 jam', () => {
    render(
      <EventsAddHarness
        isEditing={false}
        initialForm={{
          title: '',
          creator: '',
          director: '',
          status: 'upcoming',
          date: '',
          end_date: '',
          description: '',
          location: '',
          gmaps_url: '',
          youtube_url: '',
        }}
      />
    );

    expect(screen.getByText('Tambah Pementasan')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-header"]')).toHaveClass('text-center');
    expect(document.body.querySelectorAll('[data-slot="dialog-close"]')).toHaveLength(0);

    expect(screen.getByText('Status Pementasan')).toBeInTheDocument();
    const statusTrigger = screen.getByRole('combobox', { name: /status pementasan/i });
    expect(statusTrigger).toHaveTextContent('Akan Dimulai');

    expect(screen.getByLabelText('Nama Pementasan')).toHaveAttribute(
      'placeholder',
      'Masukkan nama pementasan'
    );
    expect(screen.getByLabelText('Karya')).toHaveAttribute(
      'placeholder',
      'Masukkan nama penulis karya'
    );
    expect(screen.getByLabelText('Sutradara')).toHaveAttribute(
      'placeholder',
      'Masukkan nama sutradara'
    );
    expect(screen.getByLabelText('Tanggal Mulai')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Pilih jam' })).toHaveTextContent('19');
    expect(screen.getByRole('combobox', { name: 'Pilih menit' })).toHaveTextContent('30');
    expect(screen.getByLabelText('Tanggal Selesai (Opsional)')).toBeInTheDocument();
    expect(screen.queryByLabelText(/jam selesai/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Sinopsis Cerita')).toHaveAttribute(
      'placeholder',
      'Masukkan sinopsis cerita'
    );
    expect(screen.getByLabelText('Lokasi Pementasan')).toHaveAttribute(
      'placeholder',
      'Masukkan lokasi pementasan'
    );
    expect(screen.getByLabelText('Google Maps')).toHaveAttribute(
      'placeholder',
      'Masukkan tautan Google Maps'
    );
    expect(screen.getByLabelText('YouTube')).toHaveAttribute(
      'placeholder',
      'Masukkan tautan YouTube'
    );

    const fieldsWithPlaceholder = document.body.querySelectorAll('[placeholder]');
    fieldsWithPlaceholder.forEach((el) => {
      expect(el.getAttribute('placeholder') || '').not.toMatch(/contoh/i);
    });
  });

  it('mengubah form lewat dropdown Status Pementasan (menyembunyikan dropdown jam & menit saat Sudah Selesai)', () => {
    render(
      <EventsAddHarness
        isEditing={false}
        initialForm={{
          title: 'Panen Anak',
          creator: 'Manik Sukadana',
          director: 'Rendra',
          status: 'upcoming',
          date: '2026-08-03T19:30:00',
          end_date: '2026-08-04',
          description: '',
          location: '',
          gmaps_url: '',
          youtube_url: '',
        }}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Pilih jam' })).toHaveTextContent('19');
    expect(screen.getByRole('combobox', { name: 'Pilih menit' })).toHaveTextContent('30');

    const statusTrigger = screen.getByRole('combobox', { name: /status pementasan/i });
    fireEvent.click(statusTrigger);
    fireEvent.click(screen.getByRole('option', { name: 'Sudah Selesai' }));

    expect(statusTrigger).toHaveTextContent('Sudah Selesai');
    expect(screen.queryByRole('combobox', { name: 'Pilih jam' })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Pilih menit' })).not.toBeInTheDocument();
    expect(screen.getByLabelText('Tanggal Pementasan')).toBeInTheDocument();

    fireEvent.click(statusTrigger);
    fireEvent.click(screen.getByRole('option', { name: 'Akan Dimulai' }));
    expect(screen.getByRole('combobox', { name: 'Pilih jam' })).toHaveTextContent('19');
    expect(screen.getByRole('combobox', { name: 'Pilih menit' })).toHaveTextContent('30');
  });

  it('mengubah jam dan menit secara langsung lewat dropdown 24 jam di mode Edit', async () => {
    const onSave = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <EventsAddHarness
        isEditing
        onSave={onSave}
        initialForm={{
          title: 'Sandyakala',
          creator: 'Pratiwi',
          director: 'Rendra',
          status: 'upcoming',
          date: '2026-12-10T19:30:00',
          end_date: '',
          description: 'Lakon panggung utama.',
          location: 'Gedung Kesenian',
          gmaps_url: 'https://maps.google.com/?q=1',
          youtube_url: 'https://youtube.com/watch?v=123',
        }}
      />
    );

    expect(screen.getByText('Edit Pementasan')).toBeInTheDocument();
    expect(screen.getByLabelText('Karya')).toHaveValue('Pratiwi');
    expect(screen.getByLabelText('Sutradara')).toHaveValue('Rendra');

    const hourTrigger = screen.getByRole('combobox', { name: 'Pilih jam' });
    const minuteTrigger = screen.getByRole('combobox', { name: 'Pilih menit' });
    expect(hourTrigger).toHaveTextContent('19');
    expect(minuteTrigger).toHaveTextContent('30');

    // Ubah tanggal lewat Popover + Calendar
    fireEvent.click(screen.getByLabelText('Tanggal Mulai'));
    fireEvent.click(screen.getByRole('button', { name: /15/i }));

    // Ubah jam & menit lewat dropdown langsung (24 jam: 20:15)
    fireEvent.click(hourTrigger);
    fireEvent.click(screen.getByRole('option', { name: '20' }));
    expect(hourTrigger).toHaveTextContent('20');

    fireEvent.click(minuteTrigger);
    fireEvent.click(screen.getByRole('option', { name: '15' }));
    expect(minuteTrigger).toHaveTextContent('15');

    // Ekstraksi iframe Google Maps otomatis
    const gmapsInput = screen.getByLabelText('Google Maps');
    fireEvent.change(gmapsInput, {
      target: { value: '<iframe src="https://maps.google.com/embed?pb=xyz"></iframe>' },
    });
    expect(gmapsInput).toHaveValue('https://maps.google.com/embed?pb=xyz');

    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  }, 15000);

  it('menampilkan poster yang sudah diunggah pada bingkai 9:16 portrait saat edit', () => {
    render(
      <EventsAdd
        isOpen
        onClose={vi.fn()}
        eventForm={{
          title: 'Panen Anak',
          creator: 'Manik Sukadana',
          director: 'Rendra',
          status: 'upcoming',
          date: '2026-12-20T19:30:00',
          end_date: '',
          description: '',
          location: 'Aula',
          gmaps_url: '',
          youtube_url: '',
        }}
        setEventForm={vi.fn()}
        isEditing
        onSave={vi.fn()}
        posterPreviewUrl="https://cdn.example.com/ev-1/design.jpg?t=1700000"
      />
    );

    const posterImg = screen.getByAltText('Preview poster pementasan 9:16');
    expect(posterImg).toHaveAttribute('src', 'https://cdn.example.com/ev-1/design.jpg?t=1700000');
    expect(posterImg.parentElement).toHaveClass('aspect-[9/16]');
  });
});
