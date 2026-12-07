CREATE TABLE public.app_worksite_switches (
 id uuid PRIMARY KEY,
 source_project uuid NOT NULL REFERENCES public.projects(id),
 target_project uuid NOT NULL REFERENCES public.projects(id),
 source_employee uuid NOT NULL REFERENCES public.employees(id),
 target_employee uuid NOT NULL REFERENCES public.employees(id),
 source_in uuid NOT NULL REFERENCES public.check_ins(id),
 source_out uuid NOT NULL REFERENCES public.check_ins(id),
 target_in uuid NOT NULL REFERENCES public.check_ins(id),
 switched_at timestamptz NOT NULL
);
GRANT ALL ON public.app_worksite_switches TO service_role;
ALTER TABLE public.app_worksite_switches ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.app_switch_worksite(_id uuid, _source_project uuid, _target_project uuid, _source_employee uuid, _target_employee uuid, _source_in uuid, _lat double precision DEFAULT NULL, _lng double precision DEFAULT NULL, _accuracy double precision DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE prior public.app_worksite_switches%ROWTYPE; latest public.check_ins%ROWTYPE;
 source_pnr text; target_pnr text; at_time timestamptz := clock_timestamp(); out_id uuid := gen_random_uuid(); in_id uuid := gen_random_uuid();
BEGIN
 PERFORM pg_advisory_xact_lock(hashtext('app-switch:' || _id::text));
 SELECT * INTO prior FROM public.app_worksite_switches WHERE id = _id;
 IF FOUND THEN
  IF prior.source_project <> _source_project OR prior.target_project <> _target_project OR prior.source_employee <> _source_employee OR prior.target_employee <> _target_employee OR prior.source_in <> _source_in THEN RAISE EXCEPTION 'Ogiltigt bytesförsök'; END IF;
  RETURN jsonb_build_object('outId',prior.source_out,'inId',prior.target_in,'ts',prior.switched_at);
 END IF;
 IF _source_project = _target_project OR _source_employee = _target_employee THEN RAISE EXCEPTION 'Välj en annan arbetsplats'; END IF;
 PERFORM id FROM public.employees WHERE id IN (_source_employee,_target_employee) ORDER BY id FOR UPDATE;
 SELECT regexp_replace(e.personal_number,'[^0-9]','','g') INTO source_pnr FROM public.employees e JOIN public.companies c ON c.id=e.company_id JOIN public.projects p ON p.id=c.project_id WHERE e.id=_source_employee AND p.id=_source_project AND p.active AND p.site_brand='byggliggaren';
 SELECT regexp_replace(e.personal_number,'[^0-9]','','g') INTO target_pnr FROM public.employees e JOIN public.companies c ON c.id=e.company_id JOIN public.projects p ON p.id=c.project_id WHERE e.id=_target_employee AND p.id=_target_project AND p.active AND p.site_brand='byggliggaren';
 IF source_pnr IS NULL OR length(source_pnr) NOT IN (10,12) OR target_pnr IS DISTINCT FROM source_pnr THEN RAISE EXCEPTION 'Personuppgifterna måste stämma på båda arbetsplatserna'; END IF;
 SELECT * INTO latest FROM public.check_ins WHERE project_id=_source_project AND employee_id=_source_employee ORDER BY ts DESC,id DESC LIMIT 1;
 IF NOT FOUND OR latest.id <> _source_in OR latest.type <> 'in' OR latest.ts < at_time - interval '16 hours' THEN RAISE EXCEPTION 'Det tidigare passet har ändrats eller behöver granskas'; END IF;
 SELECT * INTO latest FROM public.check_ins WHERE project_id=_target_project AND employee_id=_target_employee ORDER BY ts DESC,id DESC LIMIT 1;
 IF FOUND AND latest.type='in' THEN RAISE EXCEPTION 'Du är redan incheckad på den nya arbetsplatsen'; END IF;
 INSERT INTO public.check_ins(id,project_id,employee_id,type,ts) VALUES(out_id,_source_project,_source_employee,'out',at_time);
 INSERT INTO public.check_ins(id,project_id,employee_id,type,ts,lat,lng,location_accuracy) VALUES(in_id,_target_project,_target_employee,'in',at_time,_lat,_lng,_accuracy);
 INSERT INTO public.app_worksite_switches(id,source_project,target_project,source_employee,target_employee,source_in,source_out,target_in,switched_at) VALUES(_id,_source_project,_target_project,_source_employee,_target_employee,_source_in,out_id,in_id,at_time);
 RETURN jsonb_build_object('outId',out_id,'inId',in_id,'ts',at_time);
END $$;
REVOKE ALL ON FUNCTION public.app_switch_worksite(uuid,uuid,uuid,uuid,uuid,uuid,double precision,double precision,double precision) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app_switch_worksite(uuid,uuid,uuid,uuid,uuid,uuid,double precision,double precision,double precision) TO service_role;