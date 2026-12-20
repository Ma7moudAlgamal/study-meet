ALTER TABLE public.app_settings
    DROP CONSTRAINT app_settings_n_session_total_stops_cap_check,
    ADD CONSTRAINT app_settings_n_session_total_stops_cap_check
        CHECK (n_session_total_stops_cap BETWEEN 2 AND 7);

ALTER TABLE public.study_sessions
    DROP CONSTRAINT study_sessions_spots_total_check,
    ADD CONSTRAINT study_sessions_spots_total_check
        CHECK (spots_total BETWEEN 2 AND 7);
