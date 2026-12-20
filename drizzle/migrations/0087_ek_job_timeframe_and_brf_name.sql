ALTER TABLE public.ek_jobs
 ADD COLUMN brf_name text NOT NULL DEFAULT '' CHECK (char_length(brf_name) <= 120),
 ADD COLUMN start_date date,
 ADD COLUMN end_date date,
 ADD CONSTRAINT ek_jobs_timeframe_order CHECK (start_date IS NULL OR end_date IS NULL OR end_date >= start_date);
CREATE OR REPLACE FUNCTION public.ek_public_view(_token text) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO public AS $$
 SELECT jsonb_build_object('kind','avtal','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address,
 'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,
 'start_date',j.start_date,'end_date',j.end_date,
 'description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,
 'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,
 'status',j.status,'approved_at',j.approved_at,'job_description',NULL,
 'rot_saved', EXISTS (SELECT 1 FROM ek_rot r WHERE r.job_id = j.id))
 FROM ek_jobs j WHERE j.token = _token AND j.status <> 'utkast' AND char_length(_token) = 32
 UNION ALL
 SELECT jsonb_build_object('kind','tillagg','firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address,
 'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,
 'start_date',NULL,'end_date',NULL,
 'description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',coalesce(c.hourly_rate,j.hourly_rate),
 'material_price',c.material_price,'material_markup_pct',coalesce(c.material_markup_pct,j.material_markup_pct),
 'status',c.status,'approved_at',c.approved_at,'job_description',j.description,'rot_saved',false)
 FROM ek_changes c JOIN ek_jobs j ON j.id = c.job_id WHERE c.token = _token AND c.status <> 'utkast' AND char_length(_token) = 32
 LIMIT 1
$$;
CREATE OR REPLACE FUNCTION public.ek_public_approve(_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO public AS $$
BEGIN
 IF _token IS NULL OR char_length(_token) <> 32 THEN RETURN NULL; END IF;
 PERFORM set_config('ek.approving','1',true);
 UPDATE ek_jobs j SET status='godkant',approved_at=now(),
 approved_snapshot=jsonb_build_object('description',j.description,'price_model',j.price_model,'fixed_price',j.fixed_price,'hourly_rate',j.hourly_rate,'material_price',j.material_price,'material_markup_pct',j.material_markup_pct,'firm_name',j.firm_name,'firm_org_nr',j.firm_org_nr,'customer_name',j.customer_name,'address',j.address,'housing_type',j.housing_type,'property_designation',j.property_designation,'apartment_no',j.apartment_no,'brf_org_nr',j.brf_org_nr,'brf_name',j.brf_name,'start_date',j.start_date,'end_date',j.end_date)
 WHERE j.token=_token AND j.status='skickat';
 UPDATE ek_changes c SET status='godkant',approved_at=now(),approved_snapshot=jsonb_build_object('description',c.description,'price_model',c.price_model,'fixed_price',c.fixed_price,'hourly_rate',c.hourly_rate,'material_price',c.material_price,'material_markup_pct',(SELECT coalesce(c.material_markup_pct,j.material_markup_pct) FROM ek_jobs j WHERE j.id=c.job_id)) WHERE c.token=_token AND c.status='skickat';
 PERFORM set_config('ek.approving','',true);
 RETURN ek_public_view(_token);
END $$;