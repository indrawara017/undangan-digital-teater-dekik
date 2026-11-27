-- ==============================================================================
-- MIGRASI: TABEL AUDIT PEMINDAIAN E-TIKET & UNDANGAN (SCAN_LOGS)
-- ==============================================================================
-- Skrip ini mencatat riwayat pemindaian tiket yang sah di pintu masuk (gate check-in)
-- Hanya mencatat upaya pemindaian dengan tanda tangan valid (SUCCESS, ALREADY_CHECKED_IN,
-- EVENT_MISMATCH, UNPAID, LEGACY). Tanda tangan palsu/cacat ditolak langsung di level
-- serverless runtime untuk melindungi database dari Write Amplification DoS.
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

-- Indeks untuk pencarian dan pemantauan cepat
CREATE INDEX IF NOT EXISTS idx_scan_logs_event ON public.scan_logs(event_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_status ON public.scan_logs(scan_status);
CREATE INDEX IF NOT EXISTS idx_scan_logs_time ON public.scan_logs(scanned_at DESC);
CREATE INDEX IF NOT EXISTS idx_scan_logs_ticket ON public.scan_logs(ticket_id);
CREATE INDEX IF NOT EXISTS idx_scan_logs_invitation ON public.scan_logs(invitation_id);

-- Row Level Security (RLS)
ALTER TABLE public.scan_logs ENABLE ROW LEVEL SECURITY;

-- Hanya Admin Terautentikasi yang dapat membaca dan menambah riwayat scan
DROP POLICY IF EXISTS "Admin full scan_logs" ON public.scan_logs;
CREATE POLICY "Admin full scan_logs" 
  ON public.scan_logs 
  FOR ALL 
  USING (auth.role() = 'authenticated');
