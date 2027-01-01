-- handle_session_member_departure(): lock the session before reading it (TODO I1)
--
-- Problem: if the host and the only other member left at the same moment, the
-- session stayed in the feed with nobody in it, and with a host who had left.
-- The member's trigger read the session (host = old host), then waited for the
-- host's leave to finish. That leave made the member the new host, but the
-- trigger still had the old copy. So it saw "not the host" and skipped the part
-- that deletes an empty session.
--
-- Fix: FOR UPDATE on the first SELECT, so the wait happens before the read.
-- Nothing else in the function changes. Postgres can't edit part of a function,
-- so the whole body is repeated here. This replaces the version in the init
-- schema; the on_member_departed trigger uses it without being recreated.
CREATE OR REPLACE FUNCTION handle_session_member_departure()
RETURNS TRIGGER AS $$
DECLARE
    v_session study_sessions%ROWTYPE;
    v_next_host UUID;
    v_remaining_count INT;
BEGIN
    -- Lock before reading, so a leave that is still finishing can't change the
    -- host after we've read it.
    SELECT * INTO v_session FROM study_sessions WHERE id = OLD.session_id FOR UPDATE;
    IF NOT FOUND THEN
        RETURN OLD; -- session already gone (e.g. a prior row in this same cascade deleted it)
    END IF;

    -- Restore the freed spot and un-Full the session if needed.
    UPDATE study_sessions
    SET spots_remaining = LEAST(spots_remaining + 1, spots_total),
        status = CASE WHEN status = 'full' THEN 'upcoming' ELSE status END
    WHERE id = OLD.session_id;

    IF v_session.host_id = OLD.user_id THEN
        SELECT COUNT(*) INTO v_remaining_count FROM session_members WHERE session_id = OLD.session_id;

        IF v_remaining_count > 0 THEN
            SELECT user_id INTO v_next_host
            FROM session_members
            WHERE session_id = OLD.session_id
            ORDER BY joined_at ASC
            LIMIT 1;

            UPDATE study_sessions SET host_id = v_next_host WHERE id = OLD.session_id;

            INSERT INTO outbound_notifications (event_type, recipient_user_id, session_id, idempotency_key)
            VALUES ('HOST_TRANSFER', v_next_host, OLD.session_id, gen_random_uuid()::text);
        ELSE
            DELETE FROM study_sessions WHERE id = OLD.session_id;
        END IF;
    END IF;

    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
