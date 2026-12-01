import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import React from 'react';
import '@testing-library/jest-dom';
import { StatusBadge } from './status-badge';
import { EmptyState } from './empty-state';
import { PageContainer } from './page-container';

describe('WP1 base UI components', () => {
  it('merender StatusBadge untuk semua status pesanan dan scanner dengan token semantik & ikon', () => {
    const { container } = render(
      <div>
        <StatusBadge status="pending" />
        <StatusBadge status="paid" />
        <StatusBadge status="rejected" />
        <StatusBadge status="expired" />
        <StatusBadge status="success" label="Check-In Berhasil" />
        <StatusBadge status="warning" label="Sudah Check-In" />
        <StatusBadge status="error" label="Tiket Tidak Valid" />
      </div>,
    );

    expect(screen.getByText('Menunggu').closest('[data-status]')).toHaveAttribute('data-status', 'pending');
    expect(screen.getByText('Menunggu').closest('[data-status]')).toHaveClass('text-warning');
    expect(screen.getByText('Lunas').closest('[data-status]')).toHaveClass('text-success');
    expect(screen.getByText('Ditolak').closest('[data-status]')).toHaveClass('text-danger');
    expect(screen.getByText('Kedaluwarsa').closest('[data-status]')).toHaveClass('text-neutral');
    expect(container.querySelectorAll('svg')).toHaveLength(7);
  });

  it('merender EmptyState dengan aksi tombol dan PageContainer responsif', () => {
    const onAction = vi.fn();
    render(
      <PageContainer size="narrow">
        <EmptyState
          title="Belum ada data"
          description="Tambahkan entri baru untuk memulai."
          actionLabel="Tambah Baru"
          onAction={onAction}
        />
      </PageContainer>,
    );

    expect(screen.getByText('Belum ada data')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Tambah Baru' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });
});
