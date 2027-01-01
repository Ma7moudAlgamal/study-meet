CREATE OR REPLACE FUNCTION public.expire_suspensions()
RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  UPDATE suspensions
  SET status = 'expired'
  WHERE status = 'active'
    AND ends_at <= now();
  UPDATE users
    SET is_suspended = false , suspended_until = NULL
    WHERE is_suspended = true
        AND suspended_until <= now()
        AND NOT EXISTS (
            SELECT 1
            FROM suspensions
            WHERE suspensions.user_id = users.id
              AND suspensions.status = 'active'
        );
END;
$$;

REVOKE ALL ON FUNCTION public.expire_suspensions() FROM PUBLIC, anon, authenticated;

-- Suspensions should end at 9 am Toronto time. That comes from ends_at, which is
-- set to 9 am when the suspension is added, not from this schedule. Running
-- every 15 minutes also means a missed run is made up by the next one.
SELECT cron.schedule('expire-suspensions', '*/15 * * * *', $$SELECT public.expire_suspensions()$$);

