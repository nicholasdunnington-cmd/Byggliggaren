ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS control_contact_phone text;

CREATE TABLE public.control_access_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  viewer_key_hash text NOT NULL,
  approve_code_hash text NOT NULL,
  requester_note text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','denied')),
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid,
  decided_via text CHECK (decided_via IS NULL OR decided_via IN ('email','app')),
  expires_at timestamptz,
  first_viewed_at timestamptz,
  last_viewed_at timestamptz,
  view_count integer NOT NULL DEFAULT 0
);
CREATE INDEX control_access_requests_project_idx ON public.control_access_requests (project_id, created_at DESC);

GRANT SELECT (id, project_id, requester_note, status, created_at, decided_at, decided_by, decided_via, expires_at, first_viewed_at, last_viewed_at, view_count)
  ON public.control_access_requests TO authenticated;
GRANT ALL ON public.control_access_requests TO service_role;

ALTER TABLE public.control_access_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "project admins read control requests" ON public.control_access_requests
  FOR SELECT TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id));

ALTER TABLE public.safety_rounds ADD COLUMN IF NOT EXISTS signed_by_employee uuid;

CREATE OR REPLACE FUNCTION public.safety_round_guard()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtext('safety_round:' || NEW.project_id::text));
    SELECT COALESCE(max(round_no), 0) + 1 INTO NEW.round_no FROM public.safety_rounds WHERE project_id = NEW.project_id;
    NEW.status := 'draft'; NEW.signed_by := NULL; NEW.signed_by_employee := NULL; NEW.signed_name := NULL; NEW.signed_email := NULL; NEW.signed_at := NULL;
    RETURN NEW;
  END IF;
  IF OLD.status = 'signed' THEN RAISE EXCEPTION 'Ett godkänt skyddsrondsprotokoll kan inte ändras'; END IF;
  NEW.project_id := OLD.project_id; NEW.round_no := OLD.round_no; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  IF NEW.status = 'signed' THEN
    NEW.signed_at := now();
    NEW.signed_by := COALESCE(auth.uid(), NEW.signed_by);
    IF (NEW.signed_by IS NULL AND NEW.signed_by_employee IS NULL) OR COALESCE(btrim(NEW.signed_name), '') = '' THEN RAISE EXCEPTION 'Godkännandet saknar namn'; END IF;
  ELSE
    NEW.signed_by := NULL; NEW.signed_by_employee := NULL; NEW.signed_name := NULL; NEW.signed_email := NULL; NEW.signed_at := NULL;
  END IF;
  RETURN NEW;
END $function$;