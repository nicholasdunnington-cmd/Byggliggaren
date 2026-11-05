CREATE FUNCTION public.validate_safety_plan_acceptance() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.projects; d public.project_documents; BEGIN
 SELECT * INTO p FROM public.projects WHERE id=NEW.project_id FOR UPDATE;
 IF NOT p.active OR p.site_brand <> 'byggliggaren' OR NOT p.documents_addon_active OR NOT p.safety_plan_required THEN RAISE EXCEPTION 'Godkännandekravet är inte aktivt'; END IF;
 SELECT * INTO d FROM public.project_documents WHERE project_id=p.id AND document_type='arbetsmiljoplan' AND subcontractor_id IS NULL FOR SHARE;
 IF d.storage_path IS NULL OR NEW.document_version IS DISTINCT FROM d.storage_path OR NEW.document_id IS DISTINCT FROM d.id THEN RAISE EXCEPTION 'Planen har ändrats. Läs den aktuella planen.'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.employees e JOIN public.companies c ON c.id=e.company_id WHERE e.id=NEW.employee_id AND c.project_id=p.id) THEN RAISE EXCEPTION 'Personen tillhör inte projektet'; END IF;
 NEW.accepted_at:=clock_timestamp(); RETURN NEW; END $$;
CREATE TRIGGER validate_safety_plan_acceptance BEFORE INSERT ON public.safety_plan_acceptances FOR EACH ROW EXECUTE FUNCTION public.validate_safety_plan_acceptance();
CREATE OR REPLACE FUNCTION public.enforce_worker_safety_plan() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.projects; version text; BEGIN
 IF NEW.type <> 'in' OR auth.uid() IS NOT NULL THEN RETURN NEW; END IF;
 SELECT * INTO p FROM public.projects WHERE id=NEW.project_id FOR UPDATE;
 IF p.site_brand='byggliggaren' AND p.documents_addon_active AND p.safety_plan_required THEN
  SELECT storage_path INTO version FROM public.project_documents WHERE project_id=p.id AND document_type='arbetsmiljoplan' AND subcontractor_id IS NULL LIMIT 1 FOR SHARE;
  IF version IS NULL OR NOT EXISTS(SELECT 1 FROM public.safety_plan_acceptances WHERE project_id=p.id AND employee_id=NEW.employee_id AND document_version=version) THEN RAISE EXCEPTION 'Du måste läsa och godkänna arbetsmiljöplanen före incheckning'; END IF;
 END IF; RETURN NEW; END $$;
REVOKE ALL ON FUNCTION public.validate_safety_plan_acceptance() FROM PUBLIC,anon,authenticated;