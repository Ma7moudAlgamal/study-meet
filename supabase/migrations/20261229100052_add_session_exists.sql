-- Does this session id exist? (TODO G2)
--
-- Problem: when the session page gets no row back, either the session doesn't
-- exist (show the 404) or RLS hid it (show the access-denied page). RLS filters
-- rows out without an error, so the page can't tell which.
--
-- Fix: a function that skips RLS and answers only "does this id exist?".
--
-- SECURITY DEFINER is what makes it skip RLS. As SECURITY INVOKER it would
-- return false for every hidden session, and the page would always show the 404.
--
-- SECURITY DEFINER functions with no access check normally go in the private
-- schema. This one is in public on purpose: the page has to call it through the
-- API, and any signed-in user may know its whole answer. Session ids are random
-- UUIDs, so they can't be guessed or listed.
--
-- Keep it a plain yes/no. Returning any column, or why the session is hidden
-- (course, gender, suspension), would leak what sessions_select_policy protects.
CREATE OR REPLACE FUNCTION public.session_exists(p_session_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.study_sessions
        WHERE id = p_session_id
    );
$$;

-- Postgres grants EXECUTE on new functions to PUBLIC, and Supabase also grants
-- it to anon directly for functions in public, so both must be revoked.
REVOKE ALL ON FUNCTION public.session_exists(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.session_exists(UUID) TO authenticated;
