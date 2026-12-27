ALTER TABLE public.outreach_queue ADD COLUMN mail_variant text CHECK (mail_variant IN ('A','B'));
ALTER TABLE public.craft_leads ADD COLUMN outreach_variant text CHECK (outreach_variant IN ('A','B'));
CREATE INDEX outreach_queue_ab_idx ON public.outreach_queue(source,mail_type,send_date,mail_variant,status);
CREATE FUNCTION public.assign_craft_outreach_variant() RETURNS trigger LANGUAGE plpgsql SET search_path=public,pg_temp AS $$
DECLARE _a integer; _b integer;
BEGIN
 IF NEW.source <> 'hantverkare' THEN RETURN NEW; END IF;
 IF NEW.mail_type='uppfoljning' THEN
   SELECT outreach_variant INTO NEW.mail_variant FROM public.craft_leads WHERE id::text=NEW.lead_id;
 ELSE
   PERFORM pg_advisory_xact_lock(hashtext('craft-ab-plan'));
   SELECT count(*) FILTER (WHERE mail_variant='A'),count(*) FILTER (WHERE mail_variant='B') INTO _a,_b FROM public.outreach_queue WHERE source='hantverkare' AND mail_type='forsta' AND send_date=NEW.send_date AND status IN ('planerad','skickar','skickad');
   NEW.mail_variant := CASE WHEN _a <= _b THEN 'A' ELSE 'B' END;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER assign_craft_outreach_variant BEFORE INSERT ON public.outreach_queue FOR EACH ROW EXECUTE FUNCTION public.assign_craft_outreach_variant();
REVOKE ALL ON FUNCTION public.assign_craft_outreach_variant() FROM PUBLIC,anon,authenticated;

CREATE OR REPLACE FUNCTION public.claim_outreach_batch(_mail_type text,_now timestamptz,_limit integer,_group text DEFAULT 'ovriga') RETURNS SETOF public.outreach_queue LANGUAGE plpgsql SECURITY DEFINER SET search_path=public,pg_temp AS $$
DECLARE
 _day date := (_now AT TIME ZONE 'Europe/Stockholm')::date;
 _start timestamptz := (_day::timestamp AT TIME ZONE 'Europe/Stockholm');
 _end timestamptz := ((_day+1)::timestamp AT TIME ZONE 'Europe/Stockholm');
 _ek boolean := _group='entreprenadkoll';
 _used integer; _room integer; _a integer; _b integer; _n integer := 0;
 _row public.outreach_queue; _claimed public.outreach_queue; _v text;
BEGIN
 IF _mail_type NOT IN ('forsta','uppfoljning') OR _group NOT IN ('ovriga','entreprenadkoll') OR _limit < 1 OR _limit > 25 THEN RAISE EXCEPTION 'Ogiltig utskicksgrupp eller batchstorlek'; END IF;
 IF public.swedish_red_day(_day) OR ((_mail_type='uppfoljning' OR _ek) AND extract(isodow FROM _day)>=6) THEN RETURN; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('outreach-daily-quota'));
 SELECT count(*),count(*) FILTER (WHERE mail_variant='A'),count(*) FILTER (WHERE mail_variant='B') INTO _used,_a,_b FROM public.outreach_queue
 WHERE mail_type=_mail_type AND (source='hantverkare')=_ek AND ((status='skickad' AND sent_at>=_start AND sent_at<_end) OR status='skickar');
 _room:=GREATEST(0,CASE WHEN _ek THEN 120 WHEN _mail_type='uppfoljning' THEN 150 ELSE 400 END-_used);
 IF _room=0 THEN RETURN; END IF;
 PERFORM set_config('app.outreach_batch_claim','1',true);
 IF _ek AND _mail_type='forsta' THEN
   FOR _row IN SELECT q.* FROM public.outreach_queue q WHERE q.source='hantverkare' AND q.mail_type='forsta' AND q.status='planerad' AND q.scheduled_at<=_now ORDER BY q.scheduled_at,q.id FOR UPDATE SKIP LOCKED LOOP
     EXIT WHEN _n>=LEAST(_limit,_room);
     _v:=coalesce(_row.mail_variant,CASE WHEN _a<=_b THEN 'A' ELSE 'B' END);
     IF (_v='A' AND _a>=60) OR (_v='B' AND _b>=60) THEN CONTINUE; END IF;
     UPDATE public.outreach_queue SET status='skickar',claimed_at=_now,attempts=attempts+1,mail_variant=_v WHERE id=_row.id RETURNING * INTO _claimed;
     IF _v='A' THEN _a:=_a+1; ELSE _b:=_b+1; END IF;
     _n:=_n+1; RETURN NEXT _claimed;
   END LOOP;
   RETURN;
 END IF;
 RETURN QUERY WITH candidates AS (
   SELECT q.id FROM public.outreach_queue q WHERE q.mail_type=_mail_type AND q.status='planerad' AND q.scheduled_at<=_now AND (q.source='hantverkare')=_ek ORDER BY q.scheduled_at,q.id LIMIT LEAST(_limit,_room) FOR UPDATE SKIP LOCKED
 ), claimed AS (
   UPDATE public.outreach_queue q SET status='skickar',claimed_at=_now,attempts=q.attempts+1 FROM candidates c WHERE q.id=c.id RETURNING q.*
 ) SELECT * FROM claimed;
END $$;
REVOKE ALL ON FUNCTION public.claim_outreach_batch(text,timestamptz,integer,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.claim_outreach_batch(text,timestamptz,integer,text) TO service_role;

DO $$ DECLARE _def text; BEGIN
 SELECT pg_get_functiondef('public.plan_outreach_followup(text,text,text,text,timestamptz,uuid)'::regprocedure) INTO _def;
 IF position('THEN 100 ELSE 150' IN _def)=0 THEN RAISE EXCEPTION 'Unexpected followup quota definition'; END IF;
 EXECUTE replace(_def,'THEN 100 ELSE 150','THEN 120 ELSE 150');
END $$;

CREATE VIEW public.craft_outreach_ab_results WITH (security_invoker=true) AS
SELECT q.mail_variant AS variant,count(*) AS sent,count(*) FILTER (WHERE c.status='nej_tack') AS declined,count(*) FILTER (WHERE c.status='registrerad') AS registered
FROM public.outreach_queue q LEFT JOIN public.craft_leads c ON c.id::text=q.lead_id
WHERE q.source='hantverkare' AND q.mail_type='forsta' AND q.status='skickad' AND q.mail_variant IS NOT NULL GROUP BY q.mail_variant;
GRANT SELECT ON public.craft_outreach_ab_results TO authenticated,service_role;
REVOKE ALL ON public.craft_outreach_ab_results FROM anon;
COMMENT ON VIEW public.craft_outreach_ab_results IS 'Admin-RLS through underlying tables. Current declined/registered status, not an email-open measurement.';