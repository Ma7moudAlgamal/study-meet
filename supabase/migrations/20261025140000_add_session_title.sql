ALTER TABLE public.study_sessions
ADD COLUMN title TEXT;

UPDATE public.study_sessions
SET title = 'Study session'
WHERE title IS NULL;

ALTER TABLE public.study_sessions
ALTER COLUMN title SET NOT NULL;

ALTER TABLE public.study_sessions
ADD CONSTRAINT study_sessions_title_nonblank
CHECK (btrim(title) <> '');

CREATE OR REPLACE FUNCTION public.check_session_title_required()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.title IS NULL OR btrim(NEW.title) = '' THEN
        RAISE EXCEPTION 'Session title is required.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER enforce_session_title_required
    BEFORE INSERT OR UPDATE OF title ON public.study_sessions
    FOR EACH ROW EXECUTE FUNCTION public.check_session_title_required();
