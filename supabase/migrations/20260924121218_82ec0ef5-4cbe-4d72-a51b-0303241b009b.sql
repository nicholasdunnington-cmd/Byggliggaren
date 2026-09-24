DROP FUNCTION IF EXISTS public.enqueue_email(TEXT, JSONB);

CREATE OR REPLACE FUNCTION public.enqueue_email(queue_name TEXT, payload JSONB, delay_seconds INT DEFAULT 0)
RETURNS BIGINT
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pgmq
AS $$
BEGIN
  RETURN pgmq.send(queue_name, payload, GREATEST(delay_seconds, 0));
EXCEPTION WHEN undefined_table THEN
  PERFORM pgmq.create(queue_name);
  RETURN pgmq.send(queue_name, payload, GREATEST(delay_seconds, 0));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.enqueue_email(TEXT, JSONB, INT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.enqueue_email(TEXT, JSONB, INT) TO service_role;