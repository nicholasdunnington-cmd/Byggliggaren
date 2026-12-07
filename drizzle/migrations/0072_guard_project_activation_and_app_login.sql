CREATE OR REPLACE FUNCTION public.guard_project_activation()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  -- Bara anrop från inloggade konton eller anonyma besökare begränsas; betalningsflödet, superadmin och schemalagda jobb går via tjänsterollen.
  IF coalesce(auth.role(), '') NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.active := false;
    NEW.documents_addon_active := false;
    RETURN NEW;
  END IF;
  IF NEW.active IS TRUE AND OLD.active IS NOT TRUE
     AND current_setting('app.restaurant_site_sync', true) IS DISTINCT FROM '1' THEN
    NEW.active := OLD.active;
  END IF;
  IF NEW.documents_addon_active IS TRUE AND OLD.documents_addon_active IS NOT TRUE THEN
    NEW.documents_addon_active := OLD.documents_addon_active;
  END IF;
  RETURN NEW;
END $$;

-- Namnet sorteras före validate_restaurant_site, som därefter får ge ett nytt verksamhetsställe huvudverksamhetens status.
CREATE TRIGGER guard_project_activation
BEFORE INSERT OR UPDATE ON public.projects
FOR EACH ROW EXECUTE FUNCTION public.guard_project_activation();

CREATE TABLE public.app_login_handoffs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  challenge text NOT NULL,
  user_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL,
  used_at timestamptz
);
CREATE INDEX app_login_handoffs_expires_at_idx ON public.app_login_handoffs (expires_at);
GRANT ALL ON public.app_login_handoffs TO service_role;
ALTER TABLE public.app_login_handoffs ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.app_login_handoffs IS 'Engångskoder som lämnar över en inloggning från telefonens webbläsare till appskalet. Nås bara av serverkod.';