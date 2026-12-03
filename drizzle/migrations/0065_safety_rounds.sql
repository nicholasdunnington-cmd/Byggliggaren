CREATE OR REPLACE FUNCTION public.construction_addon_state(_project uuid)
RETURNS text LANGUAGE sql STABLE SET search_path = public AS $$
  SELECT CASE
    WHEN p.site_brand <> 'byggliggaren' OR COALESCE(p.industry, 'bygg') <> 'bygg' THEN 'none'
    WHEN p.active AND p.documents_addon_active AND p.documents_retention_until IS NULL THEN 'write'
    WHEN (p.documents_addon_active AND p.documents_retention_until IS NULL) OR p.documents_retention_until > now() THEN 'read'
    ELSE 'none' END
  FROM public.projects p WHERE p.id = _project
$$;
REVOKE EXECUTE ON FUNCTION public.construction_addon_state(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.construction_addon_state(uuid) TO authenticated, service_role;

CREATE TABLE public.safety_rounds (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  round_no integer NOT NULL DEFAULT 0,
  round_date date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','signed')),
  responsible_name text NOT NULL DEFAULT '' CHECK (char_length(responsible_name) <= 120),
  rep_name text NOT NULL DEFAULT '' CHECK (char_length(rep_name) <= 120),
  rep_confirmed boolean NOT NULL DEFAULT false,
  participants jsonb NOT NULL DEFAULT '[]'::jsonb,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 4000),
  signed_by uuid,
  signed_name text CHECK (signed_name IS NULL OR char_length(signed_name) <= 120),
  signed_email text,
  signed_at timestamptz,
  created_by uuid NOT NULL,
  updated_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, round_no)
);
CREATE UNIQUE INDEX safety_rounds_one_draft_idx ON public.safety_rounds (project_id) WHERE status = 'draft';
CREATE INDEX safety_rounds_project_date_idx ON public.safety_rounds (project_id, round_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.safety_rounds TO authenticated;
GRANT ALL ON public.safety_rounds TO service_role;
ALTER TABLE public.safety_rounds ENABLE ROW LEVEL SECURITY;
CREATE POLICY safety_rounds_read ON public.safety_rounds FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id) AND public.construction_addon_state(project_id) IN ('write','read'));
CREATE POLICY safety_rounds_insert ON public.safety_rounds FOR INSERT TO authenticated
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND created_by = auth.uid() AND updated_by = auth.uid() AND public.construction_addon_state(project_id) = 'write');
CREATE POLICY safety_rounds_update ON public.safety_rounds FOR UPDATE TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id))
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND updated_by = auth.uid() AND public.construction_addon_state(project_id) = 'write');
CREATE POLICY safety_rounds_delete_draft ON public.safety_rounds FOR DELETE TO authenticated
  USING (status = 'draft' AND public.is_project_attendance_admin(auth.uid(), project_id));

CREATE OR REPLACE FUNCTION public.safety_round_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    PERFORM pg_advisory_xact_lock(hashtext('safety_round:' || NEW.project_id::text));
    SELECT COALESCE(max(round_no), 0) + 1 INTO NEW.round_no FROM public.safety_rounds WHERE project_id = NEW.project_id;
    NEW.status := 'draft'; NEW.signed_by := NULL; NEW.signed_name := NULL; NEW.signed_email := NULL; NEW.signed_at := NULL;
    RETURN NEW;
  END IF;
  IF OLD.status = 'signed' THEN RAISE EXCEPTION 'Ett godkänt skyddsrondsprotokoll kan inte ändras'; END IF;
  NEW.project_id := OLD.project_id; NEW.round_no := OLD.round_no; NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  IF NEW.status = 'signed' THEN
    NEW.signed_at := now();
    NEW.signed_by := COALESCE(auth.uid(), NEW.signed_by);
    IF NEW.signed_by IS NULL OR COALESCE(btrim(NEW.signed_name), '') = '' THEN RAISE EXCEPTION 'Godkännandet saknar namn'; END IF;
  ELSE
    NEW.signed_by := NULL; NEW.signed_name := NULL; NEW.signed_email := NULL; NEW.signed_at := NULL;
  END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.safety_round_guard() FROM public, anon, authenticated;
CREATE TRIGGER safety_round_guard BEFORE INSERT OR UPDATE ON public.safety_rounds FOR EACH ROW EXECUTE FUNCTION public.safety_round_guard();

CREATE TABLE public.safety_round_deviations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  round_id uuid NOT NULL REFERENCES public.safety_rounds(id) ON DELETE CASCADE,
  item_id text NOT NULL CHECK (char_length(item_id) <= 60),
  item_label text NOT NULL CHECK (char_length(item_label) <= 200),
  description text NOT NULL CHECK (char_length(description) BETWEEN 1 AND 2000),
  action text NOT NULL DEFAULT '' CHECK (char_length(action) <= 2000),
  responsible text NOT NULL DEFAULT '' CHECK (char_length(responsible) <= 160),
  due_date date,
  photo text CHECK (photo IS NULL OR char_length(photo) <= 300),
  resolved_at timestamptz,
  resolved_by uuid,
  resolved_name text CHECK (resolved_name IS NULL OR char_length(resolved_name) <= 120),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (round_id, item_id)
);
CREATE INDEX safety_round_deviations_project_open_idx ON public.safety_round_deviations (project_id) WHERE resolved_at IS NULL;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.safety_round_deviations TO authenticated;
GRANT ALL ON public.safety_round_deviations TO service_role;
ALTER TABLE public.safety_round_deviations ENABLE ROW LEVEL SECURITY;
CREATE POLICY safety_deviations_read ON public.safety_round_deviations FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id) AND public.construction_addon_state(project_id) IN ('write','read'));
CREATE POLICY safety_deviations_insert ON public.safety_round_deviations FOR INSERT TO authenticated
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND created_by = auth.uid() AND public.construction_addon_state(project_id) = 'write');
CREATE POLICY safety_deviations_update ON public.safety_round_deviations FOR UPDATE TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id))
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND public.construction_addon_state(project_id) = 'write');
CREATE POLICY safety_deviations_delete_draft ON public.safety_round_deviations FOR DELETE TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id) AND EXISTS (SELECT 1 FROM public.safety_rounds r WHERE r.id = round_id AND r.status = 'draft'));

CREATE OR REPLACE FUNCTION public.safety_round_deviation_guard() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE st text; pid uuid;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.round_id IS DISTINCT FROM OLD.round_id THEN RAISE EXCEPTION 'Avvikelsen kan inte flyttas till en annan rond'; END IF;
  SELECT status, project_id INTO st, pid FROM public.safety_rounds WHERE id = NEW.round_id;
  IF st IS NULL THEN RAISE EXCEPTION 'Skyddsronden hittades inte'; END IF;
  NEW.project_id := pid;
  IF TG_OP = 'INSERT' THEN
    IF st <> 'draft' THEN RAISE EXCEPTION 'Ett godkänt skyddsrondsprotokoll kan inte ändras'; END IF;
    NEW.resolved_at := NULL; NEW.resolved_by := NULL; NEW.resolved_name := NULL;
  ELSE
    NEW.created_by := OLD.created_by; NEW.created_at := OLD.created_at;
    IF st = 'signed' AND (NEW.item_id, NEW.item_label, NEW.description, NEW.action, NEW.responsible, NEW.due_date, NEW.photo)
       IS DISTINCT FROM (OLD.item_id, OLD.item_label, OLD.description, OLD.action, OLD.responsible, OLD.due_date, OLD.photo) THEN
      RAISE EXCEPTION 'Ett godkänt skyddsrondsprotokoll kan inte ändras';
    END IF;
    IF NEW.resolved_at IS NULL THEN
      NEW.resolved_by := NULL; NEW.resolved_name := NULL;
    ELSIF OLD.resolved_at IS NULL THEN
      NEW.resolved_at := now(); NEW.resolved_by := COALESCE(auth.uid(), NEW.resolved_by);
    ELSE
      NEW.resolved_at := OLD.resolved_at; NEW.resolved_by := OLD.resolved_by; NEW.resolved_name := OLD.resolved_name;
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.safety_round_deviation_guard() FROM public, anon, authenticated;
CREATE TRIGGER safety_round_deviation_guard BEFORE INSERT OR UPDATE ON public.safety_round_deviations FOR EACH ROW EXECUTE FUNCTION public.safety_round_deviation_guard();

CREATE TABLE public.safety_round_settings (
  project_id uuid PRIMARY KEY REFERENCES public.projects(id) ON DELETE CASCADE,
  reminder_enabled boolean NOT NULL DEFAULT false,
  interval_days integer NOT NULL DEFAULT 7 CHECK (interval_days IN (7, 14, 28)),
  weekday smallint NOT NULL DEFAULT 0 CHECK (weekday BETWEEN 0 AND 6),
  time_local text NOT NULL DEFAULT '07:00' CHECK (time_local ~ '^([01][0-9]|2[0-3]):(00|30)$'),
  notify_email boolean NOT NULL DEFAULT true,
  notify_app boolean NOT NULL DEFAULT true,
  to_admins boolean NOT NULL DEFAULT true,
  to_bas_u boolean NOT NULL DEFAULT true,
  to_rep boolean NOT NULL DEFAULT true,
  extra_emails text[] NOT NULL DEFAULT '{}' CHECK (COALESCE(array_length(extra_emails, 1), 0) <= 5),
  hidden_items text[] NOT NULL DEFAULT '{}' CHECK (COALESCE(array_length(hidden_items, 1), 0) <= 100),
  custom_items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.safety_round_settings TO authenticated;
GRANT ALL ON public.safety_round_settings TO service_role;
ALTER TABLE public.safety_round_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY safety_settings_read ON public.safety_round_settings FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id));
CREATE POLICY safety_settings_insert ON public.safety_round_settings FOR INSERT TO authenticated
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND updated_by = auth.uid() AND public.construction_addon_state(project_id) = 'write');
CREATE POLICY safety_settings_update ON public.safety_round_settings FOR UPDATE TO authenticated
  USING (public.is_project_attendance_admin(auth.uid(), project_id))
  WITH CHECK (public.is_project_attendance_admin(auth.uid(), project_id) AND updated_by = auth.uid() AND public.construction_addon_state(project_id) = 'write');

CREATE TABLE public.safety_round_reminder_runs (
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  run_date date NOT NULL,
  emails integer NOT NULL DEFAULT 0,
  notices integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (project_id, run_date)
);
GRANT ALL ON public.safety_round_reminder_runs TO service_role;
ALTER TABLE public.safety_round_reminder_runs ENABLE ROW LEVEL SECURITY;