--------------------------------------------------------------------------------
-- 1. HOST GENDER ELIGIBILITY ON SESSION CREATION
--------------------------------------------------------------------------------
-- The host is auto-added as a member (auto_add_host_to_members), so the host
-- must pass the same gender rule as anyone joining via join_session():
--   open_to_all -> any host
--   women_only  -> host gender must be 'Female'
--   men_only    -> host gender must be 'Male'
-- 'Prefer not to say' never satisfies a gendered match (PRD §3.7).
--
-- Written in the positive form ("allow only on an explicit match, otherwise
-- raise") so a NULL / missing gender lookup is rejected, not silently allowed.
-- Runs for every role, including service_role (triggers are not bypassed the
-- way RLS is).
CREATE OR REPLACE FUNCTION public.enforce_host_gender_eligibility()
RETURNS TRIGGER AS $$
DECLARE
    v_host_gender public.user_gender;
BEGIN
    IF NEW.gender_preference = 'open_to_all' THEN
        RETURN NEW;
    END IF;

    SELECT gender
    INTO v_host_gender
    FROM public.users
    WHERE id = NEW.host_id;

    IF NEW.gender_preference = 'women_only' THEN
        IF v_host_gender = 'Female' THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Only female users can host a women-only session.'
            USING ERRCODE = 'check_violation';
    END IF;

    IF NEW.gender_preference = 'men_only' THEN
        IF v_host_gender = 'Male' THEN
            RETURN NEW;
        END IF;
        RAISE EXCEPTION 'Only male users can host a men-only session.'
            USING ERRCODE = 'check_violation';
    END IF;

    -- Unknown preference value (e.g. the enum gains a value later and this
    -- function isn't updated): fail closed.
    RAISE EXCEPTION 'Unsupported session gender preference: %.', NEW.gender_preference
        USING ERRCODE = 'check_violation';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER enforce_host_gender_eligibility
    BEFORE INSERT ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.enforce_host_gender_eligibility();

--------------------------------------------------------------------------------
-- 2. GENDER PREFERENCE IS IMMUTABLE AFTER CREATION
--------------------------------------------------------------------------------
-- Product decision: a session's gender preference cannot be edited once the
-- session exists. This avoids existing members becoming ineligible for (and
-- hidden by RLS from) a session they already joined.
--
-- Because the preference never changes and every member passed the gender
-- check in join_session(), any member promoted by host succession is already
-- eligible, so no extra check is needed on host_id changes.
--
-- UPDATE OF fires whenever the column appears in the SET list, even with the
-- same value, so compare OLD vs NEW rather than rejecting outright.
CREATE OR REPLACE FUNCTION public.prevent_gender_preference_change()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.gender_preference IS DISTINCT FROM OLD.gender_preference THEN
        RAISE EXCEPTION 'A session''s gender preference cannot be changed after it is created.'
            USING ERRCODE = 'check_violation';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER enforce_gender_preference_immutable
    BEFORE UPDATE OF gender_preference ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.prevent_gender_preference_change();

--------------------------------------------------------------------------------
-- 3. LOCK DOWN WHICH users COLUMNS A USER CAN WRITE
--------------------------------------------------------------------------------
-- Previously users_update_own_policy let a user UPDATE any column of their own
-- row except is_admin, because Supabase grants table-wide UPDATE to
-- `authenticated` by default. That allowed, from the browser:
--   - is_suspended / suspended_until -> lifting their own suspension
--   - gender -> bypassing every gender check
--   - email  -> rewriting their displayed identity
--
-- Fix with a grant-list (fails closed for columns added later): remove
-- table-wide write privileges, then grant UPDATE only on editable columns.
-- RLS (users_update_own_policy) still limits *which row* they can touch;
-- column privileges limit *which columns*.
--
-- Not affected:
--   - complete_onboarding() inserts the row as SECURITY DEFINER (owner rights).
--   - Suspension/appeal triggers update is_suspended as SECURITY DEFINER.
--   - service_role (seed/test scripts, admin tooling) keeps its own grants.
--
-- Gender is deliberately NOT editable. A user who picked the wrong gender
-- deletes their account and onboards again.
REVOKE INSERT, UPDATE, DELETE ON public.users FROM anon, authenticated;
GRANT UPDATE (first_name, last_name) ON public.users TO authenticated;

--------------------------------------------------------------------------------
-- 4. user_courses: CHANGE COURSES VIA DELETE + INSERT ONLY
--------------------------------------------------------------------------------
-- user_courses_policy is FOR ALL, so a user could UPDATE a row's course_id in
-- place. That skips the AFTER DELETE trigger (handle_course_unenrollment), so
-- the user would stay a member of active sessions for a course they are no
-- longer enrolled in. Dropping a course must be a DELETE (fires the cleanup
-- trigger) and adding one an INSERT (fires the 6-course cap trigger).
REVOKE UPDATE ON public.user_courses FROM anon, authenticated;
