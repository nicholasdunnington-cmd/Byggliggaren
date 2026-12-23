ALTER TABLE public.ek_jobs
  ADD COLUMN withdrawal text CHECK (withdrawal IS NULL OR withdrawal IN ('standard','bradskande')),
  ADD COLUMN early_start_requested_at timestamptz;
COMMENT ON COLUMN public.ek_jobs.withdrawal IS 'Consumer withdrawal terms in the quote: standard = 14 days with form, bradskande = urgent repair at the customer''s request. NULL = agreement from before the choice, no such terms.';
COMMENT ON COLUMN public.ek_jobs.early_start_requested_at IS 'Set only by ek_public_approve when the customer ticks that work may start during the withdrawal period.';

CREATE OR REPLACE FUNCTION public.ek_guard()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$
DECLARE approving boolean := coalesce(current_setting('ek.approving', true), '') = '1';
  free text[] := ARRAY['status','sent_at','approved_at','approved_snapshot','updated_at','total_hours','material_total','receipt_paths'];
BEGIN
  NEW.updated_at := now(); NEW.owner_id := OLD.owner_id; NEW.token := OLD.token; NEW.created_at := OLD.created_at;
  IF NOT approving THEN
    NEW.approved_at := OLD.approved_at; NEW.approved_snapshot := OLD.approved_snapshot;
    IF NEW.status = 'godkant' AND OLD.status NOT IN ('godkant','klart') THEN RAISE EXCEPTION 'Klartecken kan bara lämnas av kunden via länken'; END IF;
    IF OLD.status IN ('godkant','klart') AND NEW.status IN ('utkast','skickat') THEN RAISE EXCEPTION 'Ett godkänt avtal kan inte öppnas igen. Lägg till ett tillägg i stället.'; END IF;
  END IF;
  IF TG_TABLE_NAME = 'ek_jobs' THEN
    free := free || ARRAY['photo_paths','invoiced_at','paid_at','rot_subcontractor_used','early_start_requested_at'];
    IF NOT approving THEN NEW.early_start_requested_at := OLD.early_start_requested_at; END IF;
    IF NEW.status <> 'klart' THEN NEW.invoiced_at := NULL; NEW.paid_at := NULL;
    ELSIF NEW.invoiced_at IS NULL THEN
      IF NEW.paid_at IS NOT NULL AND OLD.paid_at IS NULL THEN NEW.invoiced_at := NEW.paid_at; ELSE NEW.paid_at := NULL; END IF;
    END IF;
  END IF;
  IF (OLD.status IN ('godkant','klart') OR (OLD.status = 'skickat' AND NEW.status <> 'utkast')) AND (to_jsonb(NEW) - free) IS DISTINCT FROM (to_jsonb(OLD) - free) THEN RAISE EXCEPTION 'Det som skickats till kunden kan inte ändras. Öppna utkastet igen eller lägg till ett tillägg.'; END IF;
  IF NEW.status = 'skickat' AND OLD.status = 'utkast' THEN NEW.sent_at := now(); END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.ek_public_view(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $$
 SELECT jsonb_build_object('kind','avtal','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'firm_logo_data',j.firm_logo_data,'terms_version',j.terms_version,'customer_name',j.customer_name,'address',j.address,
 'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,
 'start_date',j.start_date,'end_date',j.end_date,
 'description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,
 'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,
 'status',j.status,'approved_at',j.approved_at,'job_description',NULL,'rot_eligible',j.rot_eligible,
 'rot_saved', EXISTS (SELECT 1 FROM ek_rot r WHERE r.job_id = j.id))
 || jsonb_build_object('payment_days',j.payment_days,'oral_change_limit',j.oral_change_limit,'extra_terms',j.extra_terms,'withdrawal',j.withdrawal,'early_start_requested_at',j.early_start_requested_at)
 FROM ek_jobs j WHERE j.token = _token AND j.status <> 'utkast' AND char_length(_token) = 32
 UNION ALL
 SELECT jsonb_build_object('kind','tillagg','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'firm_logo_data',j.firm_logo_data,'terms_version',j.terms_version,'customer_name',j.customer_name,'address',j.address,
 'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,
 'start_date',NULL,'end_date',NULL,
 'description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',coalesce(c.hourly_rate,j.hourly_rate),
 'material_price',c.material_price,'material_markup_pct',coalesce(c.material_markup_pct,j.material_markup_pct),
 'status',c.status,'approved_at',c.approved_at,'job_description',j.description,'rot_eligible',j.rot_eligible,'rot_saved',false)
 FROM ek_changes c JOIN ek_jobs j ON j.id = c.job_id WHERE c.token = _token AND c.status <> 'utkast' AND char_length(_token) = 32
 LIMIT 1
$$;

DROP FUNCTION public.ek_public_approve(text);
CREATE FUNCTION public.ek_public_approve(_token text, _early_start boolean DEFAULT false) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN NULL; END IF;
 PERFORM set_config('ek.approving','1',true);
 UPDATE ek_jobs j SET status='godkant',approved_at=now(),
 early_start_requested_at = CASE WHEN coalesce(_early_start,false) AND j.withdrawal = 'standard' THEN now() ELSE NULL END,
 approved_snapshot=jsonb_build_object('description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,'firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'firm_logo_data',j.firm_logo_data,'terms_version',j.terms_version,'customer_name',j.customer_name,'address',j.address,'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,'start_date',j.start_date,'end_date',j.end_date,'rot_eligible',j.rot_eligible)
 || jsonb_build_object('payment_days',j.payment_days,'oral_change_limit',j.oral_change_limit,'extra_terms',j.extra_terms,'withdrawal',j.withdrawal,'early_start_requested', coalesce(_early_start,false) AND j.withdrawal = 'standard')
 WHERE j.token=_token AND j.status='skickat';
 UPDATE ek_changes c SET status='godkant',approved_at=now(),approved_snapshot=jsonb_build_object('description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',c.hourly_rate,'material_price',c.material_price,'material_markup_pct',(SELECT coalesce(c.material_markup_pct,j.material_markup_pct) FROM ek_jobs j WHERE j.id=c.job_id)) WHERE c.token=_token AND c.status='skickat';
 PERFORM set_config('ek.approving','',true);
 RETURN ek_public_view(_token);
END $$;
REVOKE EXECUTE ON FUNCTION public.ek_public_approve(text, boolean) FROM public;
GRANT EXECUTE ON FUNCTION public.ek_public_approve(text, boolean) TO anon, authenticated, service_role;