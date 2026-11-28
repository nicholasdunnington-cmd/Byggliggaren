ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS selfcheck_enabled boolean NOT NULL DEFAULT true;
ALTER TABLE public.shifts ADD COLUMN IF NOT EXISTS selfcheck boolean NOT NULL DEFAULT false;

CREATE TABLE public.selfcheck_points (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  kind text NOT NULL CHECK (kind IN ('temp','check')),
  frequency text NOT NULL DEFAULT 'daily' CHECK (frequency IN ('daily','weekly','monthly','as_needed')),
  min_temp numeric(5,1),
  max_temp numeric(5,1),
  help_key text,
  sort integer NOT NULL DEFAULT 0,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, project_id)
);
CREATE INDEX selfcheck_points_project_idx ON public.selfcheck_points (project_id, sort);
GRANT SELECT, INSERT, UPDATE ON public.selfcheck_points TO authenticated;
GRANT ALL ON public.selfcheck_points TO service_role;
ALTER TABLE public.selfcheck_points ENABLE ROW LEVEL SECURITY;

CREATE POLICY "selfcheck points read" ON public.selfcheck_points FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id));
CREATE POLICY "selfcheck points insert" ON public.selfcheck_points FOR INSERT TO authenticated
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id)
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.site_brand = 'personalloggen'));
CREATE POLICY "selfcheck points update" ON public.selfcheck_points FOR UPDATE TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id))
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id));

CREATE TABLE public.selfcheck_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  point_id uuid NOT NULL,
  log_date date NOT NULL,
  value numeric(5,1),
  ok boolean NOT NULL DEFAULT true,
  limit_min numeric(5,1),
  limit_max numeric(5,1),
  action text CHECK (action IS NULL OR length(action) <= 500),
  note text CHECK (note IS NULL OR length(note) <= 500),
  signed_by_name text NOT NULL CHECK (length(btrim(signed_by_name)) BETWEEN 1 AND 120),
  signed_by_user uuid,
  signed_by_employee uuid,
  signed_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (point_id, project_id) REFERENCES public.selfcheck_points(id, project_id) ON DELETE CASCADE,
  CHECK (ok OR (action IS NOT NULL AND length(btrim(action)) > 0))
);
CREATE INDEX selfcheck_logs_project_date_idx ON public.selfcheck_logs (project_id, log_date, signed_at);
CREATE INDEX selfcheck_logs_point_idx ON public.selfcheck_logs (point_id, project_id);
GRANT SELECT, INSERT ON public.selfcheck_logs TO authenticated;
GRANT ALL ON public.selfcheck_logs TO service_role;
ALTER TABLE public.selfcheck_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "selfcheck logs read" ON public.selfcheck_logs FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id));
CREATE POLICY "selfcheck logs sign" ON public.selfcheck_logs FOR INSERT TO authenticated
  WITH CHECK (public.is_project_member(auth.uid(), project_id) AND signed_by_user = auth.uid() AND signed_by_employee IS NULL
    AND EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.site_brand = 'personalloggen'));

-- Gränsvärdet som gällde vid mätningen sparas på raden och avgör om värdet är godkänt.
CREATE OR REPLACE FUNCTION public.selfcheck_log_evaluate() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE pt public.selfcheck_points%ROWTYPE;
BEGIN
  SELECT * INTO pt FROM public.selfcheck_points WHERE id = NEW.point_id AND project_id = NEW.project_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Kontrollpunkten finns inte'; END IF;
  NEW.signed_at := now();
  IF pt.kind = 'temp' THEN
    IF NEW.value IS NULL THEN RAISE EXCEPTION 'Temperatur saknas'; END IF;
    NEW.limit_min := pt.min_temp;
    NEW.limit_max := pt.max_temp;
    NEW.ok := (pt.min_temp IS NULL OR NEW.value >= pt.min_temp) AND (pt.max_temp IS NULL OR NEW.value <= pt.max_temp);
  ELSE
    NEW.value := NULL; NEW.limit_min := NULL; NEW.limit_max := NULL;
  END IF;
  IF NOT NEW.ok AND (NEW.action IS NULL OR length(btrim(NEW.action)) = 0) THEN
    RAISE EXCEPTION 'Ange vad som gjordes åt avvikelsen';
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.selfcheck_log_evaluate() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER selfcheck_log_evaluate BEFORE INSERT ON public.selfcheck_logs
  FOR EACH ROW EXECUTE FUNCTION public.selfcheck_log_evaluate();