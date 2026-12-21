ALTER TABLE public.ek_jobs
  ADD COLUMN photo_paths text[] NOT NULL DEFAULT '{}',
  ADD COLUMN invoiced_at timestamptz,
  ADD COLUMN paid_at timestamptz,
  ADD CONSTRAINT ek_jobs_photo_limit CHECK (cardinality(photo_paths) <= 12);

ALTER TABLE public.ek_changes
  ADD COLUMN photo_paths text[] NOT NULL DEFAULT '{}',
  ADD CONSTRAINT ek_changes_photo_limit CHECK (cardinality(photo_paths) <= 4);

CREATE OR REPLACE FUNCTION public.ek_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
DECLARE approving boolean := coalesce(current_setting('ek.approving', true), '') = '1';
  free text[] := ARRAY['status','sent_at','approved_at','approved_snapshot','updated_at','total_hours','material_total','receipt_paths'];
BEGIN
  NEW.updated_at := now();
  NEW.owner_id := OLD.owner_id;
  NEW.token := OLD.token;
  NEW.created_at := OLD.created_at;
  IF NOT approving THEN
    NEW.approved_at := OLD.approved_at;
    NEW.approved_snapshot := OLD.approved_snapshot;
    IF NEW.status = 'godkant' AND OLD.status NOT IN ('godkant','klart') THEN
      RAISE EXCEPTION 'Klartecken kan bara lämnas av kunden via länken';
    END IF;
    IF OLD.status IN ('godkant','klart') AND NEW.status IN ('utkast','skickat') THEN
      RAISE EXCEPTION 'Ett godkänt avtal kan inte öppnas igen. Lägg till ett tillägg i stället.';
    END IF;
  END IF;
  IF TG_TABLE_NAME = 'ek_jobs' THEN
    -- The job's own photos and its invoicing marks are the craftsman's notes, not part of what the customer approved.
    free := free || ARRAY['photo_paths','invoiced_at','paid_at'];
    IF NEW.status <> 'klart' THEN
      NEW.invoiced_at := NULL;
      NEW.paid_at := NULL;
    ELSIF NEW.invoiced_at IS NULL THEN
      IF NEW.paid_at IS NOT NULL AND OLD.paid_at IS NULL THEN NEW.invoiced_at := NEW.paid_at; ELSE NEW.paid_at := NULL; END IF;
    END IF;
  END IF;
  IF (OLD.status IN ('godkant','klart') OR (OLD.status = 'skickat' AND NEW.status <> 'utkast'))
     AND (to_jsonb(NEW) - free) IS DISTINCT FROM (to_jsonb(OLD) - free) THEN
    RAISE EXCEPTION 'Det som skickats till kunden kan inte ändras. Öppna utkastet igen eller lägg till ett tillägg.';
  END IF;
  IF NEW.status = 'skickat' AND OLD.status = 'utkast' THEN NEW.sent_at := now(); END IF;
  RETURN NEW;
END $function$;