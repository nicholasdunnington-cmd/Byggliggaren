REVOKE EXECUTE ON FUNCTION public.scheduled_email_queue_counts() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.scheduled_email_queue_counts() TO service_role;