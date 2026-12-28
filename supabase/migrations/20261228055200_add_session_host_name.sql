-- Host's name for the session page (TODO F2)
--
-- Problem: the session page shows the host's full name (PRD §3.3), but
-- users_read_policy only lets a student read their own row in users.
--
-- Loosening that policy is not an option: RLS hides rows, not columns, so
-- anyone who could read the host's row could also read their email, gender and
-- suspension status.
--
-- Fix: two functions, each doing one half of the job.
--   private.user_full_name()        gets past RLS, but returns only a name and
--                                   can't be reached through the API.
--   public.get_session_host_name()  is reachable through the API, but runs as
--                                   the caller, so RLS on study_sessions decides
--                                   whether they get an answer.
-- That way the course / gender / suspension rules are not copied here, and
-- can't drift from sessions_select_policy.

-- Not listed under [api] schemas in config.toml, so PostgREST doesn't expose
-- it. Keep it that way, here and in the cloud project's API settings.
CREATE SCHEMA IF NOT EXISTS private;

-- SECURITY DEFINER: runs as the owner, which RLS on users does not restrict.
-- It has no access check of its own, so it must never move to public.
CREATE OR REPLACE FUNCTION private.user_full_name(p_user_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT first_name || ' ' || last_name FROM public.users WHERE id = p_user_id;
$$;

-- Deliberately NOT SECURITY DEFINER. If it were, RLS would be skipped here too
-- and any student could get the host's name for any session id, including
-- women-only sessions and courses they aren't in.
--
-- Returns NULL both for a session that doesn't exist and for one the caller
-- can't see, so it doesn't reveal which.
CREATE OR REPLACE FUNCTION public.get_session_host_name(p_session_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT private.user_full_name(host_id)
  FROM public.study_sessions
  WHERE id = p_session_id;
$$;

-- Postgres grants EXECUTE on new functions to PUBLIC, and Supabase also grants
-- it to anon directly for functions in public, so both must be revoked.
REVOKE ALL ON FUNCTION private.user_full_name(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_session_host_name(UUID) FROM PUBLIC, anon;

-- get_session_host_name() runs as the caller, so the caller needs access to
-- the helper as well. That's safe: they can only reach it through SQL, and the
-- API only lets them call functions in public.
GRANT USAGE ON SCHEMA private TO authenticated;
GRANT EXECUTE ON FUNCTION private.user_full_name(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_session_host_name(UUID) TO authenticated;
