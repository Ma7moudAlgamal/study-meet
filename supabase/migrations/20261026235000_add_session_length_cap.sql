ALTER TABLE public.app_settings
ADD COLUMN n_session_length_cap INT NOT NULL DEFAULT 5
    CHECK (n_session_length_cap > 0);

CREATE OR REPLACE FUNCTION public.enforce_session_length_cap()
RETURNS TRIGGER AS $$
DECLARE
    v_session_length_cap INT;
BEGIN
    SELECT n_session_length_cap
    INTO v_session_length_cap
    FROM public.app_settings
    WHERE id = 1;

    IF v_session_length_cap IS NULL THEN
        RAISE EXCEPTION 'Session length cap is not configured.';
    END IF;

    IF NEW.ends_at - NEW.starts_at > make_interval(hours => v_session_length_cap) THEN
        RAISE EXCEPTION 'Session duration cannot exceed % hours.', v_session_length_cap
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER enforce_session_length_cap
    BEFORE INSERT OR UPDATE OF starts_at, ends_at ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.enforce_session_length_cap();

CREATE POLICY sessions_length_cap_insert_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR INSERT TO authenticated
    WITH CHECK (
        EXTRACT(EPOCH FROM (ends_at - starts_at)) <= (
            SELECT n_session_length_cap * 3600
            FROM public.app_settings
            WHERE id = 1
        )
    );

CREATE POLICY sessions_length_cap_update_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR UPDATE TO authenticated
    USING (true)
    WITH CHECK (
        EXTRACT(EPOCH FROM (ends_at - starts_at)) <= (
            SELECT n_session_length_cap * 3600
            FROM public.app_settings
            WHERE id = 1
        )
    );