-- Session expiry (TODO B1)
--
-- Problem: nothing ever moved a session's status forward as time passed. A
-- session that ended last week still said 'upcoming'. The host cap, total cap
-- and overlap checks all count status IN ('upcoming', 'full', 'ongoing') as
-- "active", so every finished session used up one of the user's cap slots
-- forever.
--
-- Fix: expire_sessions() makes status match the clock, and pg_cron runs it on
-- a schedule.
--
-- Status lags the clock by up to one cron run (15 minutes). Anything that must
-- be exact at a session's start or end should compare starts_at / ends_at with
-- now() itself, not rely on status. join_session() already does this.
CREATE EXTENSION IF NOT EXISTS pg_cron WITH SCHEMA pg_catalog;

-- Moves sessions forward through the live statuses into a terminal one:
--   upcoming / full            -> ongoing    (started, not yet ended)
--   upcoming / full / ongoing  -> completed  (ended)
-- 'cancelled' and 'completed' are terminal, so neither UPDATE touches them.
--
-- The second UPDATE also accepts 'upcoming' and 'full' because a session can
-- start and end between two runs, and so never be seen as 'ongoing'.
--
-- The two WHERE clauses can never match the same row, so the order of the
-- UPDATEs does not matter. now() is fixed for the whole call, so both compare
-- against the same moment.
--
-- No SECURITY DEFINER: pg_cron runs this as postgres, which owns
-- study_sessions, so RLS does not apply and no extra privilege is needed.
CREATE OR REPLACE FUNCTION public.expire_sessions()
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE study_sessions
  SET status = 'ongoing'
  WHERE status IN ('full', 'upcoming')
    AND starts_at <= now()
    AND ends_at > now();

  UPDATE study_sessions
  SET status = 'completed'
  WHERE status IN ('full', 'upcoming', 'ongoing')
   AND ends_at <= now();
END;
$$;

-- Only pg_cron should run this. Without the REVOKE, any browser could call it
-- via supabase.rpc('expire_sessions'), because Postgres grants EXECUTE to
-- PUBLIC by default and Supabase grants it to anon and authenticated.
REVOKE ALL ON FUNCTION public.expire_sessions() FROM PUBLIC, anon, authenticated;

-- Every 15 minutes, at :00, :15, :30 and :45. The create-session form only
-- lets sessions start and end on those quarter hours, so each run lands
-- exactly on a start/end time and form-created sessions change status
-- within seconds.
--
-- That 15-minute grid is enforced by the form only, not by the DB. A session
-- inserted off the grid (e.g. 14:07 via the API) just changes status up to 15
-- minutes late: a stale label and a cap slot held a little longer. It is never
-- unsafe, because join_session() checks starts_at itself.
--
-- Not every minute: each run also adds a row to cron.job_run_details, which
-- is never cleaned up automatically (96 rows/day instead of 1,440).
--
-- Calling cron.schedule with the same job name updates the existing job
-- instead of adding a duplicate, so this migration is safe to re-run.
SELECT cron.schedule('expire-sessions', '*/15 * * * *', $$SELECT public.expire_sessions()$$);
