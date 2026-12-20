ALTER TABLE public.app_settings
ADD COLUMN n_session_booking_window_months INT NOT NULL DEFAULT 3
    CHECK (n_session_booking_window_months > 0);

CREATE OR REPLACE FUNCTION public.enforce_session_booking_window()
RETURNS TRIGGER AS $$
DECLARE
    v_booking_window_months INT;
BEGIN
    SELECT n_session_booking_window_months
    INTO v_booking_window_months
    FROM public.app_settings
    WHERE id = 1;

    IF v_booking_window_months IS NULL THEN
        RAISE EXCEPTION 'Session booking window is not configured.';
    END IF;

    IF NEW.starts_at > NOW() + make_interval(months => v_booking_window_months) THEN
        RAISE EXCEPTION 'Session start time is outside the configured % month booking window.',
            v_booking_window_months
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER enforce_session_booking_window
    BEFORE INSERT OR UPDATE OF starts_at ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.enforce_session_booking_window();

CREATE POLICY sessions_booking_window_insert_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR INSERT TO authenticated
    WITH CHECK (
        starts_at <= NOW() + make_interval(
            months => (SELECT n_session_booking_window_months
                       FROM public.app_settings
                       WHERE id = 1)
        )
    );

CREATE POLICY sessions_booking_window_update_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR UPDATE TO authenticated
    USING (true)
    WITH CHECK (
        starts_at <= NOW() + make_interval(
            months => (SELECT n_session_booking_window_months
                       FROM public.app_settings
                       WHERE id = 1)
        )
    );
