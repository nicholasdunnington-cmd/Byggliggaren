ALTER TABLE public.projects ADD COLUMN safety_plan_required boolean NOT NULL DEFAULT false;
CREATE TABLE public.safety_plan_acceptances (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 employee_id uuid NOT NULL,
 employee_name text NOT NULL,
 company_name text NOT NULL,
 document_id uuid NOT NULL,
 document_version text NOT NULL,
 document_filename text NOT NULL,
 accepted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 UNIQUE(project_id,employee_id,document_version)
);
GRANT SELECT ON public.safety_plan_acceptances TO authenticated;
GRANT SELECT,INSERT ON public.safety_plan_acceptances TO service_role;
ALTER TABLE public.safety_plan_acceptances ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superadmin reads safety plan acceptance history" ON public.safety_plan_acceptances FOR SELECT TO authenticated USING(public.has_role(auth.uid(),'admin'::public.app_role));
CREATE INDEX safety_plan_acceptances_history ON public.safety_plan_acceptances(project_id,accepted_at DESC,id DESC);
CREATE TRIGGER protect_safety_plan_acceptances BEFORE UPDATE OR DELETE ON public.safety_plan_acceptances FOR EACH ROW EXECUTE FUNCTION public.protect_attendance_history();
CREATE FUNCTION public.validate_safety_plan_requirement() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF NEW.safety_plan_required AND (NEW.safety_plan_required IS DISTINCT FROM OLD.safety_plan_required OR NEW.site_brand IS DISTINCT FROM OLD.site_brand) THEN
  IF NEW.site_brand <> 'byggliggaren' OR NOT NEW.documents_addon_active THEN RAISE EXCEPTION 'Kravet gäller endast byggprojekt med aktivt dokumenttillägg'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.project_documents WHERE project_id=NEW.id AND document_type='arbetsmiljoplan' AND subcontractor_id IS NULL AND storage_path IS NOT NULL) THEN RAISE EXCEPTION 'Ladda upp arbetsmiljöplanen först'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER validate_safety_plan_requirement BEFORE UPDATE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.validate_safety_plan_requirement();
CREATE FUNCTION public.enforce_worker_safety_plan() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p public.projects; version text; BEGIN
 IF NEW.type <> 'in' OR auth.uid() IS NOT NULL THEN RETURN NEW; END IF;
 SELECT * INTO p FROM public.projects WHERE id=NEW.project_id FOR UPDATE;
 IF p.site_brand='byggliggaren' AND p.documents_addon_active AND p.safety_plan_required THEN
  SELECT storage_path INTO version FROM public.project_documents WHERE project_id=p.id AND document_type='arbetsmiljoplan' AND subcontractor_id IS NULL LIMIT 1;
  IF version IS NULL OR NOT EXISTS(SELECT 1 FROM public.safety_plan_acceptances WHERE project_id=p.id AND employee_id=NEW.employee_id AND document_version=version) THEN RAISE EXCEPTION 'Du måste läsa och godkänna arbetsmiljöplanen före incheckning'; END IF;
 END IF; RETURN NEW; END $$;
CREATE TRIGGER enforce_worker_safety_plan BEFORE INSERT ON public.check_ins FOR EACH ROW EXECUTE FUNCTION public.enforce_worker_safety_plan();
REVOKE ALL ON FUNCTION public.validate_safety_plan_requirement() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.enforce_worker_safety_plan() FROM PUBLIC,anon,authenticated;