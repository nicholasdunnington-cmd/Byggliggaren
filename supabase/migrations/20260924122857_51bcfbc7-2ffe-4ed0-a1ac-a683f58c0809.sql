CREATE OR REPLACE FUNCTION public.scheduled_email_queue_counts()
RETURNS TABLE(send_day date, queued bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pgmq'
AS $$
  SELECT (vt AT TIME ZONE 'Europe/Stockholm')::date AS send_day, count(*)::bigint AS queued
  FROM pgmq.q_transactional_emails
  GROUP BY 1
  ORDER BY 1;
$$;

REVOKE ALL ON FUNCTION public.scheduled_email_queue_counts() FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.scheduled_email_queue_counts() TO service_role;