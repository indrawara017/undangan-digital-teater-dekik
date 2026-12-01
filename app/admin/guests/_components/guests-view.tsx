'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';
import { Users, GraduationCap, Theater } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { AdminPagination, AdminStatStrip, ConfirmAlertDialog } from '@/app/admin/_components';
import { PAGINATION_LIMITS } from '@/lib/config/limits';
import { applyQueryRange } from '@/lib/pagination';
import { GuestToolbar } from './guest-toolbar';
import { GuestList } from './guest-list';
import { GuestAdd, type GuestFormState } from './guest-add';
import type { GuestItem } from '@/lib/types';

export interface ValidationErrors {
  name?: string;
  whatsapp?: string;
  category?: string;
}

export function validateGuest(input: Partial<GuestFormState>): ValidationErrors {
  const errors: ValidationErrors = {};

  const name = input.name ?? '';
  if (name.trim() === '') {
    errors.name = 'Nama tamu wajib diisi';
  } else {
    const nameRegex = /^[A-Za-z ]+$/;
    if (!nameRegex.test(name)) {
      errors.name = 'Nama hanya boleh mengandung huruf dan spasi';
    }
  }

  const whatsapp = input.whatsapp ?? '';
  if (whatsapp === '') {
    errors.whatsapp = 'Nomor WhatsApp wajib diisi';
  } else if (!whatsapp.startsWith('08')) {
    errors.whatsapp = 'Format nomor tidak valid';
  } else if (!/^\d+$/.test(whatsapp)) {
    errors.whatsapp = 'Hanya boleh angka';
  } else if (whatsapp.length < 10) {
    errors.whatsapp = 'Nomor minimal 10 digit';
  } else if (whatsapp.length > 13) {
    errors.whatsapp = 'Nomor maksimal 13 digit';
  }

  const category = input.category ?? '';
  if (category === '' || (category !== 'Alumni' && category !== 'Teater')) {
    errors.category = 'Silakan pilih kategori tamu';
  }

  return errors;
}

export function GuestsView() {
  const [guests, setGuests] = useState<GuestItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);

  const [filterCategory, setFilterCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const handleCategoryChange = (cat: string | null) => {
    setFilterCategory(cat);
    setPage(1);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setPage(1);
  };

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingGuest, setEditingGuest] = useState<GuestItem | null>(null);
  const [guestForm, setGuestForm] = useState<GuestFormState>({
    name: '',
    whatsapp: '',
    category: '',
    gender: 'Laki-laki',
  });
  const [formErrors, setFormErrors] = useState<ValidationErrors>({});
  const [pendingDeleteGuest, setPendingDeleteGuest] = useState<GuestItem | null>(null);

  const queryGuests = useCallback(async () => {
    let query = supabase
      .from('guests')
      .select('id, name, slug, category, gender, whatsapp, ai_message, created_at', {
        count: 'exact',
      })
      .order('created_at', { ascending: false });

    if (filterCategory && typeof query.eq === 'function') {
      query = query.eq('category', filterCategory);
    }

    const trimmed = searchQuery.trim();
    if (trimmed && typeof query.ilike === 'function') {
      query = query.ilike('name', `%${trimmed}%`);
    }

    const rangedQuery = applyQueryRange(query, page, PAGINATION_LIMITS.adminPageSize);
    const { data, count } = await rangedQuery;
    const rows = (data as GuestItem[] | null) ?? [];
    return {
      rows,
      count: typeof count === 'number' ? count : rows.length,
    };
  }, [filterCategory, searchQuery, page]);

  const fetchData = useCallback(async () => {
    const { rows, count } = await queryGuests();
    setGuests(rows);
    setTotalCount(count);
    setLoading(false);
  }, [queryGuests]);

  useEffect(() => {
    let active = true;
    queryGuests().then(({ rows, count }) => {
      if (!active) return;
      setGuests(rows);
      setTotalCount(count);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [queryGuests]);

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingGuest(null);
    setFormErrors({});
  };

  const handleSaveGuest = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors = validateGuest(guestForm);
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});

    let wa = guestForm.whatsapp.trim();
    if (wa.startsWith('0')) wa = '62' + wa.substring(1);
    if (wa.startsWith('+62')) wa = '62' + wa.substring(3);

    if (editingGuest) {
      const { error } = await supabase
        .from('guests')
        .update({
          name: guestForm.name,
          whatsapp: wa,
          category: guestForm.category,
          gender: guestForm.category === 'Teater' ? null : guestForm.gender,
        })
        .eq('id', editingGuest.id);
      if (error) toast.error(error.message);
      else {
        toast.success('Data tamu undangan berhasil diperbarui');
        closeModal();
        void fetchData();
      }
    } else {
      const baseSlug = guestForm.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)+/g, '');
      let finalSlug = baseSlug;

      const { data: existing } = await supabase
        .from('guests')
        .select('slug')
        .eq('slug', baseSlug)
        .maybeSingle();
      if (existing) {
        finalSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;
      }

      const { error } = await supabase.from('guests').insert([
        {
          name: guestForm.name,
          whatsapp: wa,
          slug: finalSlug,
          category: guestForm.category,
          gender: guestForm.category === 'Teater' ? null : guestForm.gender,
        },
      ]);
      if (error) toast.error(error.message);
      else {
        toast.success('Tamu undangan baru berhasil ditambahkan');
        closeModal();
        void fetchData();
      }
    }
  };

  const handleDeleteGuest = (guest: GuestItem) => {
    setPendingDeleteGuest(guest);
  };

  const executeDeleteGuest = async () => {
    if (!pendingDeleteGuest) return;
    const { error } = await supabase
      .from('guests')
      .delete()
      .eq('id', pendingDeleteGuest.id);
    if (error) toast.error(error.message);
    else {
      toast.success('Tamu undangan berhasil dihapus');
      void fetchData();
    }
  };

  const openAddModal = () => {
    setEditingGuest(null);
    setGuestForm({ name: '', whatsapp: '', category: '', gender: 'Laki-laki' });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const openEditModal = (g: GuestItem) => {
    setEditingGuest(g);
    setGuestForm({
      name: g.name,
      whatsapp: g.whatsapp || '',
      category: g.category || 'Alumni',
      gender: g.gender || 'Laki-laki',
    });
    setFormErrors({});
    setIsModalOpen(true);
  };

  const filteredGuests = guests.filter((g) => {
    const matchCategory = filterCategory ? g.category === filterCategory : true;
    const matchSearch = g.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const alumniCount = guests.filter((g) => g.category === 'Alumni').length;
  const teaterCount = guests.filter((g) => g.category === 'Teater').length;

  const guestStats = [
    { label: 'Total Tamu', value: totalCount || guests.length, icon: Users },
    { label: 'Alumni', value: alumniCount, icon: GraduationCap },
    { label: 'Teater', value: teaterCount, icon: Theater },
  ];

  return (
    <div className="flex flex-col gap-4 pb-10">
      <AdminStatStrip items={guestStats} ariaLabel="Statistik Tamu" />

      <GuestToolbar
        filterCategory={filterCategory}
        setFilterCategory={handleCategoryChange}
        searchQuery={searchQuery}
        setSearchQuery={handleSearchChange}
        onAddGuest={openAddModal}
      />

      <Card className="overflow-hidden py-0">
        <GuestList
          guests={filteredGuests}
          loading={loading}
          onEditGuest={openEditModal}
          onDeleteGuest={handleDeleteGuest}
          onAddGuest={openAddModal}
        />
        <AdminPagination
          page={page}
          totalCount={totalCount || filteredGuests.length}
          onPageChange={setPage}
          itemLabel="tamu"
          loading={loading}
        />
      </Card>

      <GuestAdd
        isOpen={isModalOpen}
        onClose={closeModal}
        guestForm={guestForm}
        setGuestForm={setGuestForm}
        formErrors={formErrors}
        handleSaveGuest={handleSaveGuest}
        editingGuest={editingGuest}
      />

      <ConfirmAlertDialog
        open={Boolean(pendingDeleteGuest)}
        onOpenChange={(open) => !open && setPendingDeleteGuest(null)}
        title={`Hapus tamu "${pendingDeleteGuest?.name || ''}"?`}
        description="Data tamu beserta tautan undangan digitalnya akan dihapus permanen."
        confirmLabel="Hapus Tamu"
        onConfirm={executeDeleteGuest}
      />
    </div>
  );
}
