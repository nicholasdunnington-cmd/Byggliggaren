ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS parent_project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS projects_parent_project_id_idx ON public.projects(parent_project_id);
COMMENT ON COLUMN public.projects.parent_project_id IS 'Restaurangboken: extra verksamhetsställe (max 2) that shares the parent project subscription and mirrors its activation state.';

CREATE OR REPLACE FUNCTION public.validate_restaurant_site()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE p public.projects; n integer;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.parent_project_id IS NOT DISTINCT FROM OLD.parent_project_id THEN
    IF NEW.parent_project_id IS NOT NULL AND current_setting('app.restaurant_site_sync', true) IS DISTINCT FROM '1' THEN
      NEW.active := OLD.active;
      NEW.cancel_at_period_end := OLD.cancel_at_period_end;
      NEW.current_period_end := OLD.current_period_end;
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.parent_project_id IS NULL THEN
    IF TG_OP = 'UPDATE' THEN
      NEW.active := false;
      NEW.cancel_at_period_end := false;
      NEW.current_period_end := NULL;
    END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'UPDATE' THEN
    RAISE EXCEPTION 'Verksamhetsstället kan inte flyttas till ett annat abonnemang';
  END IF;
  SELECT * INTO p FROM public.projects WHERE id = NEW.parent_project_id FOR UPDATE;
  IF p.id IS NULL OR p.parent_project_id IS NOT NULL OR p.site_brand <> 'personalloggen'
     OR NEW.site_brand <> 'personalloggen' OR p.owner_id IS DISTINCT FROM NEW.owner_id THEN
    RAISE EXCEPTION 'Verksamhetsstället kan bara läggas till på en egen verksamhet i Restaurangboken';
  END IF;
  SELECT count(*) INTO n FROM public.projects WHERE parent_project_id = p.id;
  IF n >= 2 THEN
    RAISE EXCEPTION 'Abonnemanget har redan tre verksamhetsställen. Skapa en ny verksamhet för fler ställen.';
  END IF;
  NEW.active := p.active;
  NEW.cancel_at_period_end := p.cancel_at_period_end;
  NEW.current_period_end := p.current_period_end;
  NEW.stripe_subscription_id := NULL;
  NEW.stripe_customer_id := NULL;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS validate_restaurant_site ON public.projects;
CREATE TRIGGER validate_restaurant_site BEFORE INSERT OR UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.validate_restaurant_site();

CREATE OR REPLACE FUNCTION public.sync_restaurant_sites()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.parent_project_id IS NULL
     AND (NEW.active, NEW.cancel_at_period_end, NEW.current_period_end) IS DISTINCT FROM (OLD.active, OLD.cancel_at_period_end, OLD.current_period_end) THEN
    PERFORM set_config('app.restaurant_site_sync', '1', true);
    UPDATE public.projects
       SET active = NEW.active, cancel_at_period_end = NEW.cancel_at_period_end, current_period_end = NEW.current_period_end
     WHERE parent_project_id = NEW.id;
    PERFORM set_config('app.restaurant_site_sync', '', true);
  END IF;
  RETURN NULL;
END $$;

DROP TRIGGER IF EXISTS sync_restaurant_sites ON public.projects;
CREATE TRIGGER sync_restaurant_sites AFTER UPDATE OF active, cancel_at_period_end, current_period_end ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.sync_restaurant_sites();

REVOKE EXECUTE ON FUNCTION public.validate_restaurant_site() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.sync_restaurant_sites() FROM PUBLIC, anon, authenticated;