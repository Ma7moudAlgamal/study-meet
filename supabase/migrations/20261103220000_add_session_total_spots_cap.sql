ALTER TABLE public.app_settings
ADD COLUMN n_session_total_stops_cap INT NOT NULL DEFAULT 6
    CHECK (n_session_total_stops_cap BETWEEN 2 AND 6);

CREATE OR REPLACE FUNCTION public.enforce_session_total_spots_cap()
RETURNS TRIGGER AS $$
DECLARE
    v_total_spots_cap INT;
BEGIN
    SELECT n_session_total_stops_cap
    INTO v_total_spots_cap
    FROM public.app_settings
    WHERE id = 1;

    IF v_total_spots_cap IS NULL THEN
        RAISE EXCEPTION 'Session total spots cap is not configured.';
    END IF;

    IF NEW.spots_total > v_total_spots_cap THEN
        RAISE EXCEPTION 'Session total spots cannot exceed %.', v_total_spots_cap
            USING ERRCODE = 'check_violation';
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER enforce_session_total_spots_cap
    BEFORE INSERT OR UPDATE OF spots_total ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.enforce_session_total_spots_cap();

CREATE POLICY sessions_total_spots_cap_insert_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR INSERT TO authenticated
    WITH CHECK (
        spots_total <= (
            SELECT n_session_total_stops_cap
            FROM public.app_settings
            WHERE id = 1
        )
    );

CREATE POLICY sessions_total_spots_cap_update_policy ON public.study_sessions
    AS RESTRICTIVE
    FOR UPDATE TO authenticated
    USING (true)
    WITH CHECK (
        spots_total <= (
            SELECT n_session_total_stops_cap
            FROM public.app_settings
            WHERE id = 1
        )
    );
