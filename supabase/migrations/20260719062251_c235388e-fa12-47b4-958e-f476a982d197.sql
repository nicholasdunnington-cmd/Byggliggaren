
-- Fix mutable search_path on email queue helpers
ALTER FUNCTION public.enqueue_email(text, jsonb) SET search_path = public, pgmq;
ALTER FUNCTION public.read_email_batch(text, integer, integer) SET search_path = public, pgmq;
ALTER FUNCTION public.delete_email(text, bigint) SET search_path = public, pgmq;
ALTER FUNCTION public.move_to_dlq(text, text, bigint, jsonb) SET search_path = public, pgmq;

-- Tighten permissive INSERT policies on analytics tables with basic validation
DROP POLICY IF EXISTS "anyone can insert page_views" ON public.page_views;
CREATE POLICY "anyone can insert page_views"
ON public.page_views
FOR INSERT
WITH CHECK (
  length(session_id) BETWEEN 1 AND 128
  AND length(visitor_id) BETWEEN 1 AND 128
  AND length(path) BETWEEN 1 AND 2048
  AND (referrer IS NULL OR length(referrer) <= 2048)
  AND (user_agent IS NULL OR length(user_agent) <= 1024)
  AND (user_id IS NULL OR user_id = auth.uid())
);

DROP POLICY IF EXISTS "anyone can insert page_events" ON public.page_events;
CREATE POLICY "anyone can insert page_events"
ON public.page_events
FOR INSERT
WITH CHECK (
  length(session_id) BETWEEN 1 AND 128
  AND length(visitor_id) BETWEEN 1 AND 128
  AND length(path) BETWEEN 1 AND 2048
  AND length(event_name) BETWEEN 1 AND 128
  AND (target IS NULL OR length(target) <= 2048)
  AND (user_id IS NULL OR user_id = auth.uid())
);
