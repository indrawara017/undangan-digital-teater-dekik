-- Scoped RPC untuk memperbarui rsvp_status tamu undangan secara aman
-- walaupun SUPABASE_SERVICE_ROLE_KEY belum terkonfigurasi di environment server.
-- Hanya boleh mengubah kolom rsvp_status menjadi 'attending' atau 'declined'
-- apabila pasangan (id, guest_id) cocok; kolom checked_in / lainnya tetap terkunci RLS.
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

REVOKE ALL ON FUNCTION public.update_guest_rsvp(UUID, UUID, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_guest_rsvp(UUID, UUID, TEXT) TO anon, authenticated, service_role;
