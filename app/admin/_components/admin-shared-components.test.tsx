import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { AdminFormModal } from './admin-form-modal';
import { AdminDataTable } from './admin-data-table';
import { ImageCropField } from './image-crop-field';

describe('WP4 shared admin components', () => {
  it('AdminFormModal merender DialogHeader terpusat, DialogBody, DialogFooter tanpa tombol X', () => {
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    const onClose = vi.fn();

    render(
      <AdminFormModal
        open
        onClose={onClose}
        title="Tambah Data"
        onSubmit={onSubmit}
        submitLabel="Simpan Data"
      >
        <input aria-label="Nama" defaultValue="Teater Dekik" />
      </AdminFormModal>,
    );

    expect(screen.getByText('Tambah Data')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-header"]')).toHaveClass('text-center');
    expect(document.body.querySelector('[data-slot="dialog-body"]')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-footer"]')).toBeInTheDocument();
    expect(document.body.querySelector('[data-slot="dialog-close"]')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Simpan Data' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('AdminDataTable menampilkan tabel desktop, kartu mobile, skeleton loading, dan empty state', () => {
    const { rerender } = render(
      <AdminDataTable
        data={[]}
        loading
        loadingText="Memuat anggota..."
        columns={[{ id: 'name', header: 'Nama', cell: (r: { id: string; name: string }) => r.name }]}
        keyExtractor={(r) => r.id}
        renderMobileCard={(r) => <div>{r.name}</div>}
      />,
    );

    expect(screen.getByRole('status', { name: 'Memuat anggota...' })).toBeInTheDocument();

    rerender(
      <AdminDataTable
        data={[]}
        loading={false}
        columns={[{ id: 'name', header: 'Nama', cell: (r: { id: string; name: string }) => r.name }]}
        keyExtractor={(r) => r.id}
        renderMobileCard={(r) => <div>{r.name}</div>}
        emptyState={<div>Belum ada data</div>}
      />,
    );

    expect(screen.getByText('Belum ada data')).toBeInTheDocument();

    rerender(
      <AdminDataTable
        data={[{ id: '1', name: 'Raka' }]}
        loading={false}
        columns={[{ id: 'name', header: 'Nama', cell: (r: { id: string; name: string }) => r.name }]}
        keyExtractor={(r) => r.id}
        renderMobileCard={(r) => <span>Kartu {r.name}</span>}
      />,
    );

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByText('Raka')).toBeInTheDocument();
    expect(screen.getByText('Kartu Raka')).toBeInTheDocument();
  });

  it('ImageCropField menerapkan rasio 9:16 dan meneruskan event unggah file', () => {
    const onFileChange = vi.fn();

    render(
      <ImageCropField
        id="poster-field"
        label="Poster (9:16)"
        ratio="9:16"
        ariaLabel="Unggah poster"
        onFileChange={onFileChange}
      />,
    );

    const input = screen.getByLabelText('Unggah poster');
    expect(input.parentElement).toHaveClass('aspect-[9/16]');

    const file = new File(['abc'], 'poster.jpg', { type: 'image/jpeg' });
    fireEvent.change(input, { target: { files: [file] } });
    expect(onFileChange).toHaveBeenCalledTimes(1);
  });
});
