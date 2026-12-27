DO $$
DECLARE _n integer; _total integer:=0; _a integer; _b integer; _r public.outreach_queue;
BEGIN
 BEGIN
  IF EXISTS(SELECT 1 FROM public.outreach_queue WHERE source='hantverkare' AND status IN ('planerad','skickar')) THEN RAISE EXCEPTION 'Cannot isolate quota test from pending craft queue'; END IF;
  FOR _n IN 1..121 LOOP
   INSERT INTO public.outreach_queue(source,lead_id,lead_name,to_email,send_date,scheduled_at,mail_type) VALUES('hantverkare',gen_random_uuid()::text,'A/B temporary verification','ab-verification-'||_n||'@example.invalid','2099-01-12','2099-01-12 07:00:00+01','forsta');
  END LOOP;
  SELECT count(*) FILTER(WHERE mail_variant='A'),count(*) FILTER(WHERE mail_variant='B') INTO _a,_b FROM public.outreach_queue WHERE source='hantverkare' AND lead_name='A/B temporary verification';
  IF _a<>61 OR _b<>60 THEN RAISE EXCEPTION 'A/B planning imbalance: %, %',_a,_b; END IF;
  FOR _n IN 1..16 LOOP
   FOR _r IN SELECT * FROM public.claim_outreach_batch('forsta','2099-01-12 10:00:00+01',8,'entreprenadkoll') LOOP _total:=_total+1; END LOOP;
  END LOOP;
  IF _total<>120 THEN RAISE EXCEPTION 'Atomic cap failed: %',_total; END IF;
  SELECT count(*) FILTER(WHERE mail_variant='A'),count(*) FILTER(WHERE mail_variant='B') INTO _a,_b FROM public.outreach_queue WHERE source='hantverkare' AND lead_name='A/B temporary verification' AND status='skickar';
  IF _a<>60 OR _b<>60 THEN RAISE EXCEPTION 'Variant cap failed: %, %',_a,_b; END IF;
  SELECT count(*) INTO _n FROM public.claim_outreach_batch('forsta','2099-01-17 10:00:00+01',8,'entreprenadkoll');
  IF _n<>0 THEN RAISE EXCEPTION 'Weekend guard failed'; END IF;
  RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='A/B quota verification passed; roll back test rows';
 EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'A/B planning, repeated claims, 60/60 caps and weekend guard passed; test rows rolled back';
 END;
END $$;