ALTER TABLE public.bookkeeping_vouchers ADD COLUMN fiscal_year integer NOT NULL DEFAULT 0;
UPDATE public.bookkeeping_vouchers SET fiscal_year=extract(year from voucher_date)::integer;
ALTER TABLE public.receipts ADD COLUMN fiscal_year integer NOT NULL DEFAULT 0;
UPDATE public.receipts SET fiscal_year=extract(year from created_at AT TIME ZONE 'Europe/Stockholm')::integer;
ALTER TABLE public.bookkeeping_vouchers DROP CONSTRAINT bookkeeping_vouchers_voucher_number_key;
ALTER TABLE public.bookkeeping_vouchers ADD CONSTRAINT bookkeeping_vouchers_year_number_key UNIQUE(fiscal_year,voucher_number);
ALTER TABLE public.receipts DROP CONSTRAINT receipts_receipt_number_key;
ALTER TABLE public.receipts ADD CONSTRAINT receipts_year_number_key UNIQUE(fiscal_year,receipt_number);
CREATE TABLE public.bookkeeping_year_archives (
 fiscal_year integer PRIMARY KEY CHECK(fiscal_year BETWEEN 2000 AND 2200),
 archive_id uuid NOT NULL DEFAULT gen_random_uuid(),
 status text NOT NULL DEFAULT 'preparing' CHECK(status IN ('preparing','archived')),
 storage_path text NOT NULL,
 created_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 archived_at timestamptz,
 manifest jsonb NOT NULL DEFAULT '{}'::jsonb
);
GRANT SELECT ON public.bookkeeping_year_archives TO authenticated;
GRANT ALL ON public.bookkeeping_year_archives TO service_role;
ALTER TABLE public.bookkeeping_year_archives ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read year archives" ON public.bookkeeping_year_archives FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins read accounting archive files" ON storage.objects FOR SELECT TO authenticated USING (bucket_id='bookkeeping-archives' AND (select public.has_role((select auth.uid()),'admin')));
CREATE POLICY "Admins upload preparing accounting archive" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='bookkeeping-archives' AND (select public.has_role((select auth.uid()),'admin')) AND EXISTS(SELECT 1 FROM public.bookkeeping_year_archives a WHERE a.storage_path=name AND a.status='preparing'));
CREATE OR REPLACE FUNCTION public.bookkeeping_assert_open_year(y integer) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('bookkeeping-year-'||y));
 IF EXISTS(SELECT 1 FROM public.bookkeeping_year_archives WHERE fiscal_year=y) THEN RAISE EXCEPTION 'År % är låst för arkivering. Verifikat och underlag kan inte ändras.',y; END IF;
END $$;
REVOKE ALL ON FUNCTION public.bookkeeping_assert_open_year(integer) FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.assign_voucher_number() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 NEW.fiscal_year:=extract(year from NEW.voucher_date)::integer;
 PERFORM public.bookkeeping_assert_open_year(NEW.fiscal_year);
 SELECT coalesce(max(voucher_number),0)+1 INTO NEW.voucher_number FROM public.bookkeeping_vouchers WHERE fiscal_year=NEW.fiscal_year;
 RETURN NEW;
END $$;
CREATE OR REPLACE FUNCTION public.assign_receipt_number() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer;
BEGIN
 NEW.fiscal_year:=extract(year from NEW.created_at AT TIME ZONE 'Europe/Stockholm')::integer;
 PERFORM public.bookkeeping_assert_open_year(NEW.fiscal_year);
 SELECT coalesce(max(substring(receipt_number from 2)::integer),CASE WHEN NEW.fiscal_year<2027 THEN 1000 ELSE 0 END)+1 INTO n FROM public.receipts WHERE fiscal_year=NEW.fiscal_year AND receipt_number ~ '^A[0-9]+$';
 NEW.receipt_number:='A'||CASE WHEN NEW.fiscal_year<2027 THEN n::text ELSE lpad(n::text,greatest(5,length(n::text)),'0') END;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.assign_voucher_number() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.assign_receipt_number() FROM PUBLIC,anon,authenticated;
CREATE OR REPLACE FUNCTION public.bookkeeping_guard_year() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE old_year integer; new_year integer; old_journal uuid; new_journal uuid;
BEGIN
 IF TG_TABLE_NAME='bookkeeping_vouchers' THEN
  IF TG_OP<>'INSERT' THEN old_year:=extract(year from OLD.voucher_date)::integer; END IF;
  IF TG_OP<>'DELETE' THEN new_year:=extract(year from NEW.voucher_date)::integer; END IF;
  IF TG_OP='UPDATE' AND old_year<>new_year THEN RAISE EXCEPTION 'Ett sparat verifikat kan inte flyttas till en annan årsserie. Skapa en rättelse i rätt år.'; END IF;
  IF TG_OP='UPDATE' THEN NEW.fiscal_year:=OLD.fiscal_year; NEW.voucher_number:=OLD.voucher_number; END IF;
 ELSIF TG_TABLE_NAME='receipts' THEN
  IF TG_OP<>'INSERT' THEN old_year:=OLD.fiscal_year; END IF;
  IF TG_OP<>'DELETE' THEN new_year:=extract(year from NEW.created_at AT TIME ZONE 'Europe/Stockholm')::integer; END IF;
  IF TG_OP='UPDATE' AND old_year<>new_year THEN RAISE EXCEPTION 'En utfärdad kundfaktura kan inte flyttas till en annan årsserie.'; END IF;
  IF TG_OP='UPDATE' THEN NEW.fiscal_year:=OLD.fiscal_year; NEW.receipt_number:=OLD.receipt_number; END IF;
  IF TG_OP<>'INSERT' THEN
   FOR old_journal IN SELECT j.id FROM public.revenue_journals j JOIN public.revenue_journal_invoices i ON i.journal_id=j.id WHERE i.receipt_id=OLD.id LOOP
    PERFORM public.bookkeeping_assert_open_year((SELECT extract(year from period_month)::integer FROM public.revenue_journals WHERE id=old_journal));
   END LOOP;
  END IF;
 ELSIF TG_TABLE_NAME='bookkeeping_voucher_lines' THEN
  IF TG_OP<>'INSERT' THEN SELECT fiscal_year INTO old_year FROM public.bookkeeping_vouchers WHERE id=OLD.voucher_id; END IF;
  IF TG_OP<>'DELETE' THEN SELECT fiscal_year INTO new_year FROM public.bookkeeping_vouchers WHERE id=NEW.voucher_id; END IF;
 ELSIF TG_TABLE_NAME='bookkeeping_annual_reports' THEN
  IF TG_OP<>'INSERT' THEN old_year:=OLD.fiscal_year::integer; END IF;
  IF TG_OP<>'DELETE' THEN new_year:=NEW.fiscal_year::integer; END IF;
 ELSIF TG_TABLE_NAME='revenue_journals' THEN
  IF TG_OP<>'INSERT' THEN old_year:=extract(year from OLD.period_month)::integer; END IF;
  IF TG_OP<>'DELETE' THEN new_year:=extract(year from NEW.period_month)::integer; END IF;
 ELSIF TG_TABLE_NAME='revenue_journal_invoices' THEN
  IF TG_OP<>'INSERT' THEN SELECT extract(year from period_month)::integer INTO old_year FROM public.revenue_journals WHERE id=OLD.journal_id; END IF;
  IF TG_OP<>'DELETE' THEN SELECT extract(year from period_month)::integer INTO new_year FROM public.revenue_journals WHERE id=NEW.journal_id; END IF;
 END IF;
 IF old_year IS NOT NULL AND new_year IS NOT NULL THEN
  PERFORM public.bookkeeping_assert_open_year(least(old_year,new_year));
  IF old_year<>new_year THEN PERFORM public.bookkeeping_assert_open_year(greatest(old_year,new_year)); END IF;
 ELSE
  IF coalesce(old_year,new_year) IS NOT NULL THEN PERFORM public.bookkeeping_assert_open_year(coalesce(old_year,new_year)); END IF;
 END IF;
 IF TG_OP='DELETE' THEN RETURN OLD; END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.bookkeeping_guard_year() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER guard_bookkeeping_year BEFORE UPDATE OR DELETE ON public.bookkeeping_vouchers FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE TRIGGER guard_bookkeeping_year BEFORE UPDATE OR DELETE ON public.receipts FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE TRIGGER guard_bookkeeping_year BEFORE INSERT OR UPDATE OR DELETE ON public.bookkeeping_voucher_lines FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE TRIGGER guard_bookkeeping_year BEFORE INSERT OR UPDATE OR DELETE ON public.bookkeeping_annual_reports FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE TRIGGER guard_bookkeeping_year BEFORE INSERT OR UPDATE OR DELETE ON public.revenue_journals FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE TRIGGER guard_bookkeeping_year BEFORE INSERT OR UPDATE OR DELETE ON public.revenue_journal_invoices FOR EACH ROW EXECUTE FUNCTION public.bookkeeping_guard_year();
CREATE OR REPLACE FUNCTION public.bookkeeping_begin_archive(y integer, report_data jsonb) RETURNS public.bookkeeping_year_archives LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.bookkeeping_year_archives; aid uuid:=gen_random_uuid();
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Endast superadmin får arkivera.'; END IF;
 IF y<2000 OR y>=extract(year from now() AT TIME ZONE 'Europe/Stockholm') THEN RAISE EXCEPTION 'Räkenskapsåret måste vara avslutat innan det arkiveras.'; END IF;
 PERFORM public.bookkeeping_assert_open_year(y);
 IF NOT EXISTS(SELECT 1 FROM public.bookkeeping_vouchers WHERE fiscal_year=y) THEN RAISE EXCEPTION 'Året saknar verifikat.'; END IF;
 IF EXISTS(SELECT 1 FROM public.bookkeeping_vouchers v LEFT JOIN public.bookkeeping_voucher_lines l ON l.voucher_id=v.id WHERE v.fiscal_year=y GROUP BY v.id HAVING count(l.id)<2 OR abs(coalesce(sum(l.debit-l.credit),0))>=0.005) THEN RAISE EXCEPTION 'Alla verifikat måste ha minst två rader och balansera före arkivering.'; END IF;
 INSERT INTO public.bookkeeping_annual_reports(fiscal_year,data,updated_by,updated_at) VALUES(y::text,report_data,auth.uid(),now()) ON CONFLICT(fiscal_year) DO UPDATE SET data=excluded.data,updated_by=excluded.updated_by,updated_at=excluded.updated_at;
 INSERT INTO public.bookkeeping_year_archives(fiscal_year,archive_id,storage_path,created_by) VALUES(y,aid,y||'/'||aid||'.zip',auth.uid()) RETURNING * INTO a;
 RETURN a;
END $$;
CREATE OR REPLACE FUNCTION public.bookkeeping_finish_archive(y integer, aid uuid, file_manifest jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE a public.bookkeeping_year_archives;
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Endast superadmin får arkivera.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('bookkeeping-year-'||y));
 SELECT * INTO a FROM public.bookkeeping_year_archives WHERE fiscal_year=y AND archive_id=aid AND status='preparing' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Arkiveringen finns inte eller är redan klar.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='bookkeeping-archives' AND name=a.storage_path) THEN RAISE EXCEPTION 'ZIP-filen måste sparas först.'; END IF;
 UPDATE public.bookkeeping_year_archives SET status='archived',archived_at=now(),manifest=file_manifest WHERE fiscal_year=y AND archive_id=aid;
END $$;
CREATE OR REPLACE FUNCTION public.bookkeeping_cancel_archive(y integer, aid uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(),'admin') THEN RAISE EXCEPTION 'Endast superadmin får avbryta.'; END IF;
 PERFORM pg_advisory_xact_lock(hashtext('bookkeeping-year-'||y));
 DELETE FROM public.bookkeeping_year_archives WHERE fiscal_year=y AND archive_id=aid AND status='preparing';
END $$;
REVOKE ALL ON FUNCTION public.bookkeeping_begin_archive(integer,jsonb),public.bookkeeping_finish_archive(integer,uuid,jsonb),public.bookkeeping_cancel_archive(integer,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.bookkeeping_begin_archive(integer,jsonb),public.bookkeeping_finish_archive(integer,uuid,jsonb),public.bookkeeping_cancel_archive(integer,uuid) TO authenticated;
CREATE OR REPLACE VIEW public.bookkeeping_archive_receipts WITH (security_invoker=true) AS SELECT r.*,r.fiscal_year AS archive_year FROM public.receipts r UNION SELECT r.*,extract(year from j.period_month)::integer AS archive_year FROM public.receipts r JOIN public.revenue_journal_invoices i ON i.receipt_id=r.id JOIN public.revenue_journals j ON j.id=i.journal_id;
GRANT SELECT ON public.bookkeeping_archive_receipts TO authenticated,service_role;
COMMENT ON COLUMN public.bookkeeping_vouchers.fiscal_year IS 'Year-specific voucher numbering, determined by voucher_date. Existing numbers are retained.';
COMMENT ON COLUMN public.receipts.fiscal_year IS 'Year-specific receipt numbering, determined by created_at in Europe/Stockholm. Existing numbers are retained.';