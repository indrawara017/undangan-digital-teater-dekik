import { describe, expect, it, vi, beforeAll, afterAll } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { EventsAdd, type EventFormState } from './events-add';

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
  it('merender seluruh field wajib dengan placeholder langsung tanpa kata contoh dan desain modal terpusat tanpa X', () => {
    render(
      <EventsAddHarness
        isEditing={false}
        initialForm={{
          title: '',
          creator: '',
          director: '',
          date: '',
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
    expect(screen.getByLabelText('Tanggal Pementasan')).toBeInTheDocument();
    expect(screen.getByLabelText('Waktu')).toBeInTheDocument();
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

  it('menggunakan layout seragam di mode Edit dan mendukung pemilihan tanggal Calendar Popover + input time serta iframe Google Maps', () => {
    const onSave = vi.fn((e: React.FormEvent) => e.preventDefault());

    render(
      <EventsAddHarness
        isEditing
        onSave={onSave}
        initialForm={{
          title: 'Sandyakala',
          creator: 'Pratiwi',
          director: 'Rendra',
          date: '2026-12-10T19:30:00',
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
    expect(screen.getByLabelText('Waktu')).toHaveValue('19:30:00');

    // Ubah tanggal lewat Popover + Calendar
    fireEvent.click(screen.getByLabelText('Tanggal Pementasan'));
    const dayButton = screen.getByRole('button', { name: /15/i });
    fireEvent.click(dayButton);

    // Ubah jam
    const timeInput = screen.getByLabelText('Waktu');
    fireEvent.change(timeInput, { target: { value: '20:15:00' } });
    expect(timeInput).toHaveValue('20:15:00');

    // Ekstraksi iframe Google Maps otomatis
    const gmapsInput = screen.getByLabelText('Google Maps');
    fireEvent.change(gmapsInput, {
      target: { value: '<iframe src="https://maps.google.com/embed?pb=xyz"></iframe>' },
    });
    expect(gmapsInput).toHaveValue('https://maps.google.com/embed?pb=xyz');

    fireEvent.click(screen.getByRole('button', { name: 'Simpan' }));
    expect(onSave).toHaveBeenCalledTimes(1);
  });
});
