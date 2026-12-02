CREATE FUNCTION public.protect_outreach_followup_claim() RETURNS trigger
LANGUAGE plpgsql SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF NEW.mail_type = 'uppfoljning' AND OLD.status = 'planerad' AND NEW.status = 'skickar'
     AND current_setting('app.outreach_batch_claim', true) IS DISTINCT FROM '1' THEN
    RAISE EXCEPTION 'Uppföljningar kräver den kvotstyrda utskicksfunktionen';
  END IF;
  RETURN NEW;
END;
$function$;
CREATE TRIGGER outreach_followup_claim_guard BEFORE UPDATE OF status ON public.outreach_queue
  FOR EACH ROW EXECUTE FUNCTION public.protect_outreach_followup_claim();

CREATE OR REPLACE FUNCTION public.claim_outreach_batch(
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

  PERFORM pg_advisory_xact_lock(hashtext('outreach-daily-quota'));
  SELECT count(*) INTO _sent
  FROM public.outreach_queue
  WHERE mail_type = _mail_type AND status = 'skickad'
    AND sent_at >= _day_start AND sent_at < _day_start + interval '1 day';
  _room := GREATEST(0, CASE WHEN _mail_type = 'uppfoljning' THEN 150 ELSE 400 END - _sent);
  IF _room = 0 THEN RETURN; END IF;

  -- Tillåter bara detta atomiska uttag att flytta en uppföljning till sändning.
  PERFORM set_config('app.outreach_batch_claim', '1', true);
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
