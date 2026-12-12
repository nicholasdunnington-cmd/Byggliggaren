ALTER TABLE public.projects ADD COLUMN restaurant_trial_end timestamptz;
COMMENT ON COLUMN public.projects.restaurant_trial_end IS 'Fixed 30-day no-card trial from restaurant business creation; null for legacy projects. Immutable for ordinary clients.';
CREATE OR REPLACE FUNCTION public.guard_project_activation()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' AND NEW.site_brand = 'personalloggen' AND NEW.parent_project_id IS NULL THEN
    NEW.restaurant_trial_end := statement_timestamp() + interval '30 days';
    NEW.current_period_end := NEW.restaurant_trial_end;
    NEW.active := true;
    NEW.cancel_at_period_end := false;
    IF coalesce(auth.role(), '') IN ('authenticated', 'anon') THEN
      NEW.stripe_subscription_id := NULL;
      NEW.stripe_customer_id := NULL;
      NEW.documents_addon_active := false;
    END IF;
    RETURN NEW;
  END IF;
  IF coalesce(auth.role(), '') NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.active := false;
    NEW.documents_addon_active := false;
    NEW.restaurant_trial_end := NULL;
    RETURN NEW;
  END IF;
  NEW.restaurant_trial_end := OLD.restaurant_trial_end;
  IF OLD.site_brand = 'personalloggen' THEN
    NEW.site_brand := OLD.site_brand;
    NEW.stripe_subscription_id := OLD.stripe_subscription_id;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
    IF current_setting('app.restaurant_site_sync', true) IS DISTINCT FROM '1' THEN
      NEW.current_period_end := OLD.current_period_end;
    END IF;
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