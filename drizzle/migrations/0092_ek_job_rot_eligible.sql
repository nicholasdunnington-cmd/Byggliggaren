ALTER TABLE public.ek_jobs ADD COLUMN rot_eligible boolean;

CREATE OR REPLACE FUNCTION public.ek_public_view(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $$
 SELECT jsonb_build_object('kind','avtal','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'firm_logo_data',j.firm_logo_data,'terms_version',j.terms_version,'customer_name',j.customer_name,'address',j.address,
 'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,
 'start_date',j.start_date,'end_date',j.end_date,
 'description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,
 'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,
 'status',j.status,'approved_at',j.approved_at,'job_description',NULL,'rot_eligible',j.rot_eligible,
 'rot_saved', EXISTS (SELECT 1 FROM ek_rot r WHERE r.job_id = j.id))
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

CREATE OR REPLACE FUNCTION public.ek_public_approve(_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN NULL; END IF;
 PERFORM set_config('ek.approving','1',true);
 UPDATE ek_jobs j SET status='godkant',approved_at=now(),
 approved_snapshot=jsonb_build_object('description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,'firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'firm_logo_data',j.firm_logo_data,'terms_version',j.terms_version,'customer_name',j.customer_name,'address',j.address,'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,'start_date',j.start_date,'end_date',j.end_date,'rot_eligible',j.rot_eligible)
 WHERE j.token=_token AND j.status='skickat';
 UPDATE ek_changes c SET status='godkant',approved_at=now(),approved_snapshot=jsonb_build_object('description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',c.hourly_rate,'material_price',c.material_price,'material_markup_pct',(SELECT coalesce(c.material_markup_pct,j.material_markup_pct) FROM ek_jobs j WHERE j.id=c.job_id)) WHERE c.token=_token AND c.status='skickat';
 PERFORM set_config('ek.approving','',true);
 RETURN ek_public_view(_token);
END $$;

CREATE OR REPLACE FUNCTION public.ek_public_rot(_token text, _housing text, _property text, _brf_org_nr text, _apartment text, _pnr1 text, _pnr2 text, _share1 integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
DECLARE _job uuid;
BEGIN
  IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN false; END IF;
  SELECT id INTO _job FROM ek_jobs WHERE token = _token AND status IN ('skickat','godkant') AND rot_eligible IS DISTINCT FROM false;
  IF _job IS NULL THEN RETURN false; END IF;
  INSERT INTO ek_rot (job_id, housing_type, property_designation, brf_org_nr, apartment_no, person1_pnr, person2_pnr, share1)
  VALUES (_job, _housing, coalesce(_property,''), coalesce(_brf_org_nr,''), coalesce(_apartment,''), _pnr1, nullif(_pnr2,''), CASE WHEN nullif(_pnr2,'') IS NULL THEN 100 ELSE coalesce(_share1, 50) END)
  ON CONFLICT (job_id) DO UPDATE SET housing_type = EXCLUDED.housing_type, property_designation = EXCLUDED.property_designation,
    brf_org_nr = EXCLUDED.brf_org_nr, apartment_no = EXCLUDED.apartment_no, person1_pnr = EXCLUDED.person1_pnr,
    person2_pnr = EXCLUDED.person2_pnr, share1 = EXCLUDED.share1, updated_at = now();
  RETURN true;
END $$;