CREATE TYPE feedback_type AS ENUM ('bug', 'behaviour', 'other');

CREATE TABLE public.feedback (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID DEFAULT auth.uid() REFERENCES users(id) ON DELETE SET NULL,
    message TEXT NOT NULL CHECK(length(message) <= 2000 AND BTRIM(message) <> ''),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    type feedback_type NOT NULL
);

REVOKE ALL ON public.feedback FROM anon, authenticated;

GRANT INSERT (message, type) ON public.feedback TO authenticated;

ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY insert_feedback_policy ON public.feedback
    FOR INSERT TO authenticated
    WITH CHECK (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.enforce_feedback_cooldown()
RETURNS TRIGGER AS $$
BEGIN
    PERFORM 1 FROM public.users WHERE id = NEW.user_id FOR UPDATE;
    IF EXISTS (
        SELECT 1 FROM public.feedback
        WHERE user_id = NEW.user_id
        AND created_at > NOW() - INTERVAL '1 minute'
    ) THEN
        RAISE EXCEPTION 'You can only submit one feedback per minute.';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = '';

CREATE TRIGGER feedback_cooldown_trigger
BEFORE INSERT ON public.feedback
FOR EACH ROW EXECUTE FUNCTION public.enforce_feedback_cooldown();