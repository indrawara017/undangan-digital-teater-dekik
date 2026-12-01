-- ==============================================================================
-- Migrasi Idempoten Indeks Optimasi (WP3 — Teater Dekik / invit-app)
-- ==============================================================================
-- CATATAN PENINJAUAN MANUSIA:
-- 1. Berkas ini disiapkan khusus untuk ditinjau sebelum dijalankan manual pada
--    database produksi Supabase (tidak dijalankan otomatis oleh agent).
-- 2. Seluruh indeks berikut juga telah dideklarasikan di `schema.sql`, namun
--    disertakan secara idempoten (`IF NOT EXISTS`) untuk memastikan database
--    lama/existing turut memiliki indeks query kritis WP3.
-- ==============================================================================

CREATE INDEX IF NOT EXISTS idx_orders_number
  ON public.orders (order_number);

CREATE INDEX IF NOT EXISTS idx_orders_status
  ON public.orders (payment_status);

CREATE INDEX IF NOT EXISTS idx_tickets_order
  ON public.tickets (order_id);

CREATE INDEX IF NOT EXISTS idx_invitations_guest
  ON public.invitations (guest_id);
