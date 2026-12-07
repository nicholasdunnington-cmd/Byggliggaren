CREATE TABLE public.app_project_access (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 invited_email text NOT NULL,
 user_id uuid,
 role text NOT NULL CHECK (role IN ('builder','contractor')),
 company_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
 invited_by uuid NOT NULL,
 accepted_at timestamptz,
 revoked_at timestamptz,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(project_id,invited_email),
 CHECK ((role='builder' AND company_id IS NULL) OR (role='contractor' AND company_id IS NOT NULL)),
 CHECK (invited_email=lower(trim(invited_email)))
);
GRANT SELECT ON public.app_project_access TO authenticated;
GRANT ALL ON public.app_project_access TO service_role;
ALTER TABLE public.app_project_access ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owners and invited users read app access" ON public.app_project_access FOR SELECT TO authenticated
 USING (EXISTS(SELECT 1 FROM public.projects p WHERE p.id=project_id AND p.owner_id=auth.uid() AND p.site_brand='byggliggaren') OR (revoked_at IS NULL AND (user_id=auth.uid() OR (user_id IS NULL AND invited_email=lower(auth.jwt()->>'email')))));
CREATE FUNCTION public.validate_app_project_access() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM public.projects p WHERE p.id=NEW.project_id AND p.site_brand='byggliggaren' AND p.owner_id=NEW.invited_by) THEN RAISE EXCEPTION 'Endast byggprojektets ägare kan tilldela appbehörighet'; END IF;
 IF NEW.role='contractor' AND NOT EXISTS(SELECT 1 FROM public.companies c WHERE c.id=NEW.company_id AND c.project_id=NEW.project_id AND length(regexp_replace(c.org_nr,'[^0-9]','','g'))=10) THEN RAISE EXCEPTION 'Välj ett företag i projektet med organisationsnummer'; END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER app_project_access_guard BEFORE INSERT OR UPDATE ON public.app_project_access FOR EACH ROW EXECUTE FUNCTION public.validate_app_project_access();