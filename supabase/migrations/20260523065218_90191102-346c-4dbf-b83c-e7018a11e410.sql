
-- Audit log for check-in edits
CREATE TABLE public.check_in_audits (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  check_in_id uuid NOT NULL,
  project_id uuid NOT NULL,
  edited_by uuid NOT NULL,
  old_ts timestamptz NOT NULL,
  new_ts timestamptz NOT NULL,
  old_type text NOT NULL,
  new_type text NOT NULL,
  reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_check_in_audits_check_in ON public.check_in_audits(check_in_id);
CREATE INDEX idx_check_in_audits_project ON public.check_in_audits(project_id, created_at DESC);

ALTER TABLE public.check_in_audits ENABLE ROW LEVEL SECURITY;

-- Only project owner (or admin) can read audits for their projects. No insert/update/delete from clients.
CREATE POLICY "owner read check_in_audits" ON public.check_in_audits
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = check_in_audits.project_id AND p.owner_id = auth.uid())
    OR public.has_role(auth.uid(), 'admin'::app_role)
  );

-- Atomic edit function: updates check_in + writes audit in one transaction.
CREATE OR REPLACE FUNCTION public.edit_check_in(
  _check_in_id uuid,
  _new_ts timestamptz,
  _new_type text,
  _reason text
) RETURNS public.check_ins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_row public.check_ins;
  v_old_ts timestamptz;
  v_old_type text;
  v_project uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _new_type NOT IN ('in', 'out') THEN
    RAISE EXCEPTION 'Invalid type: must be in or out';
  END IF;

  SELECT c.ts, c.type, c.project_id INTO v_old_ts, v_old_type, v_project
  FROM public.check_ins c WHERE c.id = _check_in_id;

  IF v_project IS NULL THEN
    RAISE EXCEPTION 'Check-in not found';
  END IF;

  -- Permission: project owner or admin
  IF NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = v_project AND p.owner_id = v_user)
     AND NOT public.has_role(v_user, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Skip if no change
  IF v_old_ts = _new_ts AND v_old_type = _new_type THEN
    SELECT * INTO v_row FROM public.check_ins WHERE id = _check_in_id;
    RETURN v_row;
  END IF;

  UPDATE public.check_ins SET ts = _new_ts, type = _new_type
  WHERE id = _check_in_id RETURNING * INTO v_row;

  INSERT INTO public.check_in_audits(check_in_id, project_id, edited_by, old_ts, new_ts, old_type, new_type, reason)
  VALUES (_check_in_id, v_project, v_user, v_old_ts, _new_ts, v_old_type, _new_type, COALESCE(_reason, ''));

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.edit_check_in(uuid, timestamptz, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.edit_check_in(uuid, timestamptz, text, text) TO authenticated;
