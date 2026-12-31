-- join_session(): check membership before "not active" and "full" (TODO H1)
--
-- Problem: a member who tried to join again, e.g. from an outdated tab, was told
-- "Session is full" or "Session is not active" if either was true. The useful
-- answer is that they're already in it.
--
-- Fix: the membership check moves up to right after the row lock. Nothing else
-- in the function changes. Postgres can't edit part of a function, so the whole
-- body is repeated here. This replaces the version in the init schema.
CREATE OR REPLACE FUNCTION join_session(p_session_id UUID)
RETURNS VOID AS $$
DECLARE
    v_user_id UUID;
    v_session study_sessions%ROWTYPE;
    v_user_gender user_gender;
    v_is_suspended BOOLEAN;
    v_suspended_until TIMESTAMPTZ;
    v_total_active INT;
    v_max_total INT;
    v_is_enrolled BOOLEAN;
    v_overlap_exists BOOLEAN;
BEGIN
    v_user_id := auth.uid();
    IF v_user_id IS NULL THEN
        RAISE EXCEPTION 'Authentication required.';
    END IF;

    -- FIXED: prototype selected two columns into the same variable,
    -- clobbering is_suspended and rejecting every non-suspended user.
    SELECT is_suspended, suspended_until, gender
    INTO v_is_suspended, v_suspended_until, v_user_gender
    FROM users WHERE id = v_user_id;

    IF v_is_suspended AND (v_suspended_until IS NULL OR v_suspended_until > NOW()) THEN
        RAISE EXCEPTION 'Account is suspended or banned.';
    END IF;

    SELECT * INTO v_session FROM study_sessions WHERE id = p_session_id FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Session not found.';
    END IF;

    -- Stays after the row lock: a double-click's second request waits for the
    -- first, then sees the new membership here.
    IF EXISTS (SELECT 1 FROM session_members WHERE session_id = p_session_id AND user_id = v_user_id) THEN
        RAISE EXCEPTION 'User is already a member of this session.';
    END IF;

    IF v_session.status NOT IN ('upcoming', 'full') OR v_session.starts_at <= NOW() THEN
        RAISE EXCEPTION 'Session is not active or has already started.';
    END IF;

    IF v_session.spots_remaining <= 0 THEN
        RAISE EXCEPTION 'Session is full.';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM user_courses WHERE user_id = v_user_id AND course_id = v_session.course_id
    ) INTO v_is_enrolled;

    IF NOT v_is_enrolled THEN
        RAISE EXCEPTION 'User is not enrolled in this session''s course.';
    END IF;

    SELECT EXISTS (
        SELECT 1 FROM session_members sm
        JOIN study_sessions s ON sm.session_id = s.id
        WHERE sm.user_id = v_user_id
          AND s.status IN ('upcoming', 'full', 'ongoing')
          AND v_session.starts_at < s.ends_at
          AND v_session.ends_at > s.starts_at
    ) INTO v_overlap_exists;

    IF v_overlap_exists THEN
        RAISE EXCEPTION 'Schedule conflict: overlaps with an existing active session.';
    END IF;

    SELECT n_total_cap INTO v_max_total FROM app_settings WHERE id = 1;
    SELECT COUNT(*) INTO v_total_active
    FROM session_members sm
    JOIN study_sessions s ON sm.session_id = s.id
    WHERE sm.user_id = v_user_id AND s.status IN ('upcoming', 'full', 'ongoing');

    IF v_total_active >= v_max_total THEN
        RAISE EXCEPTION 'User has reached the maximum allowed total active sessions cap.';
    END IF;

    IF v_session.gender_preference = 'women_only' AND v_user_gender <> 'Female' THEN
        RAISE EXCEPTION 'This session is restricted to women only.';
    ELSIF v_session.gender_preference = 'men_only' AND v_user_gender <> 'Male' THEN
        RAISE EXCEPTION 'This session is restricted to men only.';
    END IF;

    INSERT INTO session_members (session_id, user_id, status)
    VALUES (p_session_id, v_user_id, 'Accepted');

    UPDATE study_sessions
    SET spots_remaining = spots_remaining - 1,
        status = CASE WHEN (spots_remaining - 1) = 0 THEN 'full'::session_status ELSE status END
    WHERE id = p_session_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
