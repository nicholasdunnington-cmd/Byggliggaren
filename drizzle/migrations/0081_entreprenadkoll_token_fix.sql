ALTER TABLE public.ek_jobs ALTER COLUMN token SET DEFAULT replace(gen_random_uuid()::text, '-', '');
ALTER TABLE public.ek_changes ALTER COLUMN token SET DEFAULT replace(gen_random_uuid()::text, '-', '');
CREATE OR REPLACE FUNCTION public.ek_new_row() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.status := 'utkast'; NEW.sent_at := NULL; NEW.approved_at := NULL; NEW.approved_snapshot := NULL;
  NEW.token := replace(gen_random_uuid()::text, '-', '');
  RETURN NEW;
END $$;