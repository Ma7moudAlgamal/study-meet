-- Booking name and room are for members only (PRD §3.3)
--
-- Problem: any classmate who could see a session could also read which room was
-- booked and under what name, without joining.
--
-- RLS can't fix this: it hides rows, not columns, and these students must still
-- see the rest of the row. So:
--   1. Students lose direct read access to the two columns.
--   2. get_session_booking() returns them, to members only.
--
-- booking_building and utm_booking_included stay readable: "a room is booked in
-- this building" helps someone decide whether to join.

--------------------------------------------------------------------------------
-- 1. COLUMN PRIVILEGES
--------------------------------------------------------------------------------
-- A column can't be revoked while the table-wide grant exists, so drop that
-- grant and list the readable columns instead. Consequences:
--   - select('*') on study_sessions now fails for students. Name the columns.
--   - A column added later is unreadable until it's granted here.
--   - Filtering or sorting by a hidden column fails too, so its value can't be
--     guessed that way.
--
-- INSERT and UPDATE are untouched: hosts still set these fields. SECURITY
-- DEFINER functions and service_role aren't affected.
REVOKE SELECT ON public.study_sessions FROM anon, authenticated;
GRANT SELECT (
  id,
  host_id,
  course_id,
  title,
  starts_at,
  ends_at,
  location,
  utm_booking_included,
  booking_building,
  spots_total,
  spots_remaining,
  gender_preference,
  note,
  status,
  created_at
) ON public.study_sessions TO authenticated;

--------------------------------------------------------------------------------
-- 2. READING THE BOOKING AS A MEMBER
--------------------------------------------------------------------------------
-- Split in two like get_session_host_name():
--   private.session_booking()     gets past the column privileges, and checks
--                                 that the caller is a member.
--   public.get_session_booking()  is reachable through the API and runs as the
--                                 caller, so sessions_select_policy (course,
--                                 gender, suspension) applies as well.
CREATE OR REPLACE FUNCTION private.session_booking(p_session_id UUID)
RETURNS TABLE (booking_name TEXT, booking_room TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT s.booking_name, s.booking_room
  FROM public.study_sessions s
  WHERE s.id = p_session_id
    AND s.utm_booking_included
    AND public.is_session_member(s.id, auth.uid());
$$;

-- Returns no rows for a non-member, a session without a booking, and a session
-- that is hidden or doesn't exist, so it doesn't reveal which.
CREATE OR REPLACE FUNCTION public.get_session_booking(p_session_id UUID)
RETURNS TABLE (booking_name TEXT, booking_room TEXT)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT b.booking_name, b.booking_room
  FROM public.study_sessions s
  CROSS JOIN LATERAL private.session_booking(s.id) b
  WHERE s.id = p_session_id;
$$;

REVOKE ALL ON FUNCTION private.session_booking(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_session_booking(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.session_booking(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_session_booking(UUID) TO authenticated;
