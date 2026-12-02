CREATE FUNCTION public.claim_outreach_batch(
  _mail_type text,
  _now timestamptz,
  _limit integer
) RETURNS SETOF public.outreach_queue
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
DECLARE
  _day date := (_now AT TIME ZONE 'Europe/Stockholm')::date;
  _day_start timestamptz := (_day::timestamp AT TIME ZONE 'Europe/Stockholm');
  _sent integer;
  _room integer;
BEGIN
  IF _mail_type NOT IN ('forsta','uppfoljning') OR _limit < 1 OR _limit > 25 THEN
    RAISE EXCEPTION 'Ogiltig utskicksgrupp eller batchstorlek';
  END IF;
  IF _mail_type = 'uppfoljning' AND extract(isodow FROM _day) >= 6 THEN
    RETURN;
  END IF;

  -- Samma lås för båda mejltyperna gör kvoträkning och uttag atomiska.
  PERFORM pg_advisory_xact_lock(hashtext('outreach-daily-quota'));
  SELECT count(*) INTO _sent
  FROM public.outreach_queue
  WHERE mail_type = _mail_type AND status = 'skickad'
    AND sent_at >= _day_start AND sent_at < _day_start + interval '1 day';
  _room := GREATEST(0, CASE WHEN _mail_type = 'uppfoljning' THEN 150 ELSE 400 END - _sent);
  IF _room = 0 THEN RETURN; END IF;

  RETURN QUERY
  WITH candidates AS (
    SELECT q.id
    FROM public.outreach_queue q
    WHERE q.mail_type = _mail_type AND q.status = 'planerad' AND q.scheduled_at <= _now
    ORDER BY q.scheduled_at, q.id
    LIMIT LEAST(_limit, _room)
    FOR UPDATE SKIP LOCKED
  ), claimed AS (
    UPDATE public.outreach_queue q
    SET status = 'skickar', claimed_at = _now, attempts = q.attempts + 1
    FROM candidates c
    WHERE q.id = c.id
    RETURNING q.*
  )
  SELECT * FROM claimed;
END;
$function$;
REVOKE ALL ON FUNCTION public.claim_outreach_batch(text,timestamptz,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_outreach_batch(text,timestamptz,integer) TO service_role;
