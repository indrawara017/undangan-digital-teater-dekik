-- ==============================================================================
-- SKEMA DATABASE TERPADU: TEATER DEKIK (PORTAL RESMI, UNDANGAN & E-TIKET)
-- ==============================================================================
-- Satu-satunya berkas skema resmi (Single Source of Truth) yang menyatukan seluruh
-- tabel, relasi, fungsi RPC, indeks, dan penguatan keamanan RLS/RBAC.
--
-- CARA PENGGUNAAN:
-- Salin seluruh isi file ini dan jalankan di SQL Editor pada Dashboard Supabase Anda.
-- Skrip ini dirancang IDEMPOTEN: aman dijalankan baik pada database baru maupun
-- database lama untuk memperbarui struktur serta kebijakan keamanan RLS/RBAC.
-- ==============================================================================

-- 0. EKSTENSI POSTGRESQL
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. STORAGE BUCKET: ASSETS
-- ==============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('assets', 'assets', true)
ON CONFLICT (id) DO UPDATE SET public = true;


-- ==============================================================================
-- 2. TABEL: EVENTS (Pementasan / Panggung)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.events (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  slug TEXT,
  creator TEXT,
  director TEXT,
  status TEXT NOT NULL DEFAULT 'upcoming' CONSTRAINT events_status_check CHECK (status IN ('upcoming', 'completed')),
  date TEXT,
  end_date TEXT,
  location TEXT,
  gmaps_url TEXT,
  description TEXT,
  is_audio_enabled BOOLEAN DEFAULT true,
  audio_url TEXT,
  youtube_url TEXT,
  spotify_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.events ADD COLUMN IF NOT EXISTS slug TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS creator TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS director TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'upcoming';
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS end_date TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS gmaps_url TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS is_audio_enabled BOOLEAN DEFAULT true;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS audio_url TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS youtube_url TEXT;
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS spotify_url TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.events'::regclass
      AND contype = 'c'
      AND (
        conname = 'events_status_check'
        OR pg_get_constraintdef(oid) ILIKE '%status%'
      )
  ) THEN
    ALTER TABLE public.events
      ADD CONSTRAINT events_status_check
      CHECK (status IN ('upcoming', 'completed'));
  END IF;
END $$;


-- ==============================================================================
-- 3. TABEL: GUESTS (Daftar Tamu Undangan / Alumni)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.guests (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  category TEXT DEFAULT 'Umum',
  gender TEXT,
  whatsapp TEXT,
  ai_message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Umum';
ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS gender TEXT;
ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS whatsapp TEXT;
ALTER TABLE public.guests ADD COLUMN IF NOT EXISTS ai_message TEXT;


-- ==============================================================================
-- 4. TABEL: INVITATIONS (Relasi Undangan per Event & RSVP Tamu)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.invitations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  guest_id UUID REFERENCES public.guests(id) ON DELETE CASCADE NOT NULL,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  rsvp_status TEXT DEFAULT 'pending' CHECK (rsvp_status IN ('pending', 'attending', 'declined')),
  checked_in BOOLEAN DEFAULT false,
  checked_in_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  UNIQUE(guest_id, event_id)
);

ALTER TABLE public.invitations ADD COLUMN IF NOT EXISTS checked_in BOOLEAN DEFAULT false;
ALTER TABLE public.invitations ADD COLUMN IF NOT EXISTS checked_in_at TIMESTAMP WITH TIME ZONE;


-- ==============================================================================
-- 5. TABEL: MEMBERS (Anggota / Cast & Crew Komunitas Teater Dekik)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.members (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  generation INTEGER CONSTRAINT members_generation_positive CHECK (generation IS NULL OR generation >= 1),
  position TEXT,
  photo_url TEXT,
  bio TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.members ADD COLUMN IF NOT EXISTS generation INTEGER;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.members'::regclass
      AND contype = 'c'
      AND (
        conname = 'members_generation_positive'
        OR pg_get_constraintdef(oid) ILIKE '%generation%'
      )
  ) THEN
    ALTER TABLE public.members
      ADD CONSTRAINT members_generation_positive
      CHECK (generation IS NULL OR generation >= 1);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS members_generation_idx
  ON public.members (generation DESC NULLS LAST, name ASC);


-- ==============================================================================
-- 5.5 TABEL: EVENT_CAST (Relasi Pemeran & Tim Produksi per Pementasan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.event_cast (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Pemeran / Tim',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'event_cast_event_member_unique'
      AND conrelid = 'public.event_cast'::regclass
  ) THEN
    ALTER TABLE public.event_cast
      ADD CONSTRAINT event_cast_event_member_unique UNIQUE (event_id, member_id);
  END IF;
END $$;


-- ==============================================================================
-- 6. TABEL: TICKET_TIERS (Kategori & Kuota Tiket per Pementasan)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.ticket_tiers (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  quota INTEGER NOT NULL DEFAULT 0,
  available_quota INTEGER NOT NULL DEFAULT 0,
  max_per_order INTEGER NOT NULL DEFAULT 5,
  sales_start TIMESTAMP WITH TIME ZONE,
  sales_end TIMESTAMP WITH TIME ZONE,
  is_active BOOLEAN DEFAULT true,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==============================================================================
-- 7. TABEL: ORDERS (Transaksi Pemesanan Tiket Online)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  event_id UUID REFERENCES public.events(id) NOT NULL,
  buyer_name TEXT NOT NULL,
  buyer_email TEXT,
  buyer_phone TEXT NOT NULL,
  total_amount INTEGER NOT NULL DEFAULT 0,
  payment_method TEXT NOT NULL DEFAULT 'manual_transfer',
  payment_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'paid', 'expired', 'rejected')),
  payment_proof_url TEXT,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  paid_at TIMESTAMP WITH TIME ZONE,
  rejected_reason TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==============================================================================
-- 8. TABEL: TICKETS (E-Tiket Penonton dengan QR Code Unik)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.tickets (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  ticket_tier_id UUID REFERENCES public.ticket_tiers(id) NOT NULL,
  ticket_code TEXT NOT NULL UNIQUE,
  qr_code_hash TEXT NOT NULL UNIQUE,
  attendee_name TEXT NOT NULL,
  is_checked_in BOOLEAN DEFAULT false,
  checked_in_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);


-- ==============================================================================
-- 8.5 TABEL: MERCHANDISE (Official Merchandise Teater Dekik)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.merchandise (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT NOT NULL,
  description TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  stock INTEGER NOT NULL DEFAULT 0,
  category TEXT NOT NULL DEFAULT 'Umum',
  image_url TEXT,
  image_urls JSONB NOT NULL DEFAULT '[]'::jsonb,
  variants JSONB DEFAULT '[]'::jsonb,
  event_id UUID REFERENCES public.events(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  is_featured BOOLEAN DEFAULT false,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

ALTER TABLE public.merchandise
  ADD COLUMN IF NOT EXISTS image_urls JSONB NOT NULL DEFAULT '[]'::jsonb;

UPDATE public.merchandise
SET image_urls = jsonb_build_array(image_url)
WHERE image_url IS NOT NULL
  AND image_url <> ''
  AND image_urls = '[]'::jsonb;


-- ==============================================================================
-- 8.6 TABEL: SCAN_LOGS & ADMIN_USERS (Audit Pemindaian & RBAC Admin)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.scan_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_id UUID REFERENCES public.events(id) ON DELETE CASCADE,
  ticket_id UUID,
  invitation_id UUID,
  ticket_code TEXT NOT NULL,
  scan_status TEXT NOT NULL CHECK (
    scan_status IN ('success', 'already_checked_in', 'event_mismatch', 'unpaid', 'legacy')
  ),
  scanned_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  scanned_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Seed admin dari user yang sudah terdaftar (aman & idempoten)
INSERT INTO public.admin_users (user_id, email)
SELECT id, email FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;


-- ==============================================================================
-- 9. FUNGSI DATABASE (STORED PROCEDURES)
-- ==============================================================================

-- 9.1 Pengurangan Kuota Tiket secara Atomik (Mencegah Race Condition / Overselling)
CREATE OR REPLACE FUNCTION public.decrease_quota_atomic(
  p_tier_id UUID,
  p_quantity INTEGER
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_available INTEGER;
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Jumlah tiket harus lebih besar dari 0';
  END IF;

  SELECT available_quota INTO v_available
  FROM public.ticket_tiers
  WHERE id = p_tier_id
  FOR UPDATE;

  IF v_available IS NULL THEN
    RAISE EXCEPTION 'Kategori tiket tidak ditemukan';
  END IF;

  IF v_available < p_quantity THEN
    RETURN false;
  END IF;

  UPDATE public.ticket_tiers
  SET available_quota = available_quota - p_quantity
  WHERE id = p_tier_id;

  RETURN true;
END;
$$;

-- 9.2 Pengembalian Kuota Per Tier (Rollback Checkout)
CREATE OR REPLACE FUNCTION public.restore_tier_quota(
  p_tier_id UUID,
  p_quantity INTEGER
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_quantity IS NULL OR p_quantity <= 0 THEN
    RAISE EXCEPTION 'Jumlah pemulihan kuota harus lebih besar dari 0';
  END IF;

  UPDATE public.ticket_tiers
  SET available_quota = LEAST(quota, available_quota + p_quantity)
  WHERE id = p_tier_id;
END;
$$;

-- 9.3 Pengembalian Kuota Tiket saat Pesanan Kedaluwarsa atau Ditolak
CREATE OR REPLACE FUNCTION public.restore_quota(
  p_order_id UUID
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: hanya admin yang diizinkan mengembalikan kuota';
  END IF;

  UPDATE public.ticket_tiers tt
  SET available_quota = LEAST(tt.quota, tt.available_quota + sub.cnt)
  FROM (
    SELECT ticket_tier_id, COUNT(*)::INTEGER as cnt
    FROM public.tickets
    WHERE order_id = p_order_id
    GROUP BY ticket_tier_id
  ) sub
  WHERE tt.id = sub.ticket_tier_id;
END;
$$;

-- 9.4 Otomatisasi Kedaluwarsa Pesanan yang Melebihi Batas Waktu Bayar
CREATE OR REPLACE FUNCTION public.expire_pending_orders()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_expired_count INTEGER := 0;
  v_order RECORD;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Forbidden: hanya admin atau service_role yang diizinkan';
  END IF;

  FOR v_order IN
    SELECT id FROM public.orders
    WHERE payment_status = 'pending'
      AND expires_at < now()
  LOOP
    PERFORM public.restore_quota(v_order.id);
    UPDATE public.orders SET payment_status = 'expired' WHERE id = v_order.id;
    v_expired_count := v_expired_count + 1;
  END LOOP;

  RETURN v_expired_count;
END;
$$;

-- 9.5 Pembaruan RSVP Tamu Undangan secara Terbatas (Hanya kolom rsvp_status)
CREATE OR REPLACE FUNCTION public.update_guest_rsvp(
  p_invitation_id UUID,
  p_guest_id UUID,
  p_status TEXT
)
RETURNS TABLE (id UUID, rsvp_status TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF p_status IS NULL OR p_status NOT IN ('attending', 'declined') THEN
    RAISE EXCEPTION 'Status RSVP tidak valid' USING ERRCODE = '22023';
  END IF;

  RETURN QUERY
  UPDATE public.invitations AS i
  SET rsvp_status = p_status
  WHERE i.id = p_invitation_id
    AND i.guest_id = p_guest_id
  RETURNING i.id, i.rsvp_status;
END;
$$;

REVOKE ALL ON FUNCTION public.decrease_quota_atomic(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrease_quota_atomic(UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.restore_tier_quota(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_tier_quota(UUID, INTEGER) TO service_role;

REVOKE ALL ON FUNCTION public.restore_quota(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.restore_quota(UUID) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.expire_pending_orders() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expire_pending_orders() TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.update_guest_rsvp(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_guest_rsvp(UUID, UUID, TEXT) TO anon, authenticated, service_role;


-- ==============================================================================
-- 10. ROW LEVEL SECURITY (RLS) & KEBIJAKAN AKSES
-- ==============================================================================
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_cast ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ticket_tiers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.merchandise ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- 10.1 Kebijakan Storage Assets
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Allow public read assets'
  ) THEN
    CREATE POLICY "Allow public read assets"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'assets');
  END IF;
END $$;

DROP POLICY IF EXISTS "Allow authenticated uploads" ON storage.objects;
CREATE POLICY "Allow authenticated uploads"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'assets' AND public.is_admin());

DROP POLICY IF EXISTS "Allow authenticated updates" ON storage.objects;
CREATE POLICY "Allow authenticated updates"
  ON storage.objects FOR UPDATE
  USING (bucket_id = 'assets' AND public.is_admin());

DROP POLICY IF EXISTS "Allow authenticated deletes" ON storage.objects;
CREATE POLICY "Allow authenticated deletes"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'assets' AND public.is_admin());

-- 10.2 Kebijakan Baca Publik (Frontend Pengunjung)
DROP POLICY IF EXISTS "Public read events" ON public.events;
DROP POLICY IF EXISTS "Allow public read access for events" ON public.events;
CREATE POLICY "Public read events" ON public.events FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read guests" ON public.guests;
DROP POLICY IF EXISTS "Allow public read access" ON public.guests;
CREATE POLICY "Public read guests" ON public.guests FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read invitations" ON public.invitations;
CREATE POLICY "Public read invitations" ON public.invitations FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read members" ON public.members;
CREATE POLICY "Public read members" ON public.members FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read event_cast" ON public.event_cast;
CREATE POLICY "Public read event_cast" ON public.event_cast FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read active tiers" ON public.ticket_tiers;
CREATE POLICY "Public read active tiers" ON public.ticket_tiers FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public read own order" ON public.orders;
CREATE POLICY "Public read own order" ON public.orders FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read tickets" ON public.tickets;
CREATE POLICY "Public read tickets" ON public.tickets FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read merchandise" ON public.merchandise;
CREATE POLICY "Public read merchandise" ON public.merchandise FOR SELECT USING (true);

-- Tutup mutasi langsung dari klien publik (mutasi wajib lewat API server tervalidasi)
DROP POLICY IF EXISTS "Public insert orders" ON public.orders;
DROP POLICY IF EXISTS "Public update own pending order" ON public.orders;
DROP POLICY IF EXISTS "Public insert tickets" ON public.tickets;
DROP POLICY IF EXISTS "Public update RSVP" ON public.invitations;
DROP POLICY IF EXISTS "Allow public update for RSVP" ON public.invitations;

-- 10.3 Kebijakan Admin (Hanya akun yang terdaftar di public.admin_users)
DROP POLICY IF EXISTS "Admins read own admin_users" ON public.admin_users;
CREATE POLICY "Admins read own admin_users" ON public.admin_users FOR SELECT USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admin full events" ON public.events;
DROP POLICY IF EXISTS "Allow authenticated full access to events" ON public.events;
CREATE POLICY "Admin full events" ON public.events FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full guests" ON public.guests;
DROP POLICY IF EXISTS "Allow authenticated full access to guests" ON public.guests;
CREATE POLICY "Admin full guests" ON public.guests FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full invitations" ON public.invitations;
CREATE POLICY "Admin full invitations" ON public.invitations FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full members" ON public.members;
CREATE POLICY "Admin full members" ON public.members FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full event_cast" ON public.event_cast;
CREATE POLICY "Admin full event_cast"
  ON public.event_cast FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full ticket_tiers" ON public.ticket_tiers;
CREATE POLICY "Admin full ticket_tiers" ON public.ticket_tiers FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full orders" ON public.orders;
CREATE POLICY "Admin full orders" ON public.orders FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full tickets" ON public.tickets;
CREATE POLICY "Admin full tickets" ON public.tickets FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full merchandise" ON public.merchandise;
CREATE POLICY "Admin full merchandise" ON public.merchandise FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admin full scan_logs" ON public.scan_logs;
CREATE POLICY "Admin full scan_logs" ON public.scan_logs FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());


-- ==============================================================================
-- 11. INDEXES (Optimasi Kinerja Query Database)
-- ==============================================================================
CREATE UNIQUE INDEX IF NOT EXISTS idx_events_slug ON public.events (slug) WHERE slug IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_events_status ON public.events (status);
CREATE INDEX IF NOT EXISTS idx_guests_slug ON public.guests(slug);
CREATE INDEX IF NOT EXISTS idx_invitations_guest ON public.invitations(guest_id);
CREATE INDEX IF NOT EXISTS idx_invitations_event ON public.invitations(event_id);
CREATE INDEX IF NOT EXISTS idx_event_cast_event ON public.event_cast (event_id);
CREATE INDEX IF NOT EXISTS idx_event_cast_member ON public.event_cast (member_id);
CREATE INDEX IF NOT EXISTS idx_ticket_tiers_event ON public.ticket_tiers(event_id);
CREATE INDEX IF NOT EXISTS idx_orders_event ON public.orders(event_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(payment_status);
CREATE INDEX IF NOT EXISTS idx_orders_number ON public.orders(order_number);
CREATE INDEX IF NOT EXISTS idx_orders_expires ON public.orders(expires_at) WHERE payment_status = 'pending';
CREATE INDEX IF NOT EXISTS idx_tickets_order ON public.tickets(order_id);
CREATE INDEX IF NOT EXISTS idx_tickets_code ON public.tickets(ticket_code);
CREATE INDEX IF NOT EXISTS idx_tickets_qr ON public.tickets(qr_code_hash);
CREATE INDEX IF NOT EXISTS idx_tickets_checkin ON public.tickets(is_checked_in) WHERE is_checked_in = false;
CREATE UNIQUE INDEX IF NOT EXISTS idx_merchandise_slug ON public.merchandise (slug);
CREATE INDEX IF NOT EXISTS idx_merchandise_event ON public.merchandise(event_id);
CREATE INDEX IF NOT EXISTS idx_merchandise_active ON public.merchandise(is_active);
CREATE INDEX IF NOT EXISTS idx_merchandise_featured ON public.merchandise(is_featured);
CREATE INDEX IF NOT EXISTS idx_scan_logs_event ON public.scan_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_status ON public.scan_logs(scan_status);
CREATE INDEX IF NOT EXISTS idx_scan_logs_time ON public.scan_logs(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_logs_ticket ON public.scan_logs(ticket_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_invitation ON public.scan_logs(invitation_id);
