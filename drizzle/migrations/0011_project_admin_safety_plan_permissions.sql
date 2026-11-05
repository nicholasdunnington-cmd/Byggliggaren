CREATE POLICY "Project administrators read safety plan acceptance history" ON public.safety_plan_acceptances FOR SELECT TO authenticated USING(public.is_project_attendance_admin(auth.uid(),project_id));
CREATE OR REPLACE FUNCTION public.validate_safety_plan_requirement() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$ BEGIN
 IF NEW.safety_plan_required IS DISTINCT FROM OLD.safety_plan_required AND auth.uid() IS NOT NULL AND NOT public.is_project_attendance_admin(auth.uid(),NEW.id) THEN RAISE EXCEPTION 'Endast projektadministratörer får ändra godkännandekravet'; END IF;
 IF NEW.safety_plan_required AND (NEW.safety_plan_required IS DISTINCT FROM OLD.safety_plan_required OR NEW.site_brand IS DISTINCT FROM OLD.site_brand) THEN
  IF NEW.site_brand <> 'byggliggaren' OR NOT NEW.documents_addon_active THEN RAISE EXCEPTION 'Kravet gäller endast byggprojekt med aktivt dokumenttillägg'; END IF;
  IF NOT EXISTS(SELECT 1 FROM public.project_documents WHERE project_id=NEW.id AND document_type='arbetsmiljoplan' AND subcontractor_id IS NULL AND storage_path IS NOT NULL) THEN RAISE EXCEPTION 'Ladda upp arbetsmiljöplanen först'; END IF;
 END IF; RETURN NEW; END $$;