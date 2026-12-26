CREATE OR REPLACE FUNCTION public.validate_restaurant_site()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
  -- Ett verksamhetsställe per abonnemang: inga nya extra ställen kan kopplas till en annan verksamhet.
  RAISE EXCEPTION 'Varje verksamhetsställe har ett eget abonnemang. Skapa en ny verksamhet för ett nytt ställe.';
END $function$;