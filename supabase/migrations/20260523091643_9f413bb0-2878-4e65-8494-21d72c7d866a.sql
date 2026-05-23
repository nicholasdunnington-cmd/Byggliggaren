
ALTER TABLE public.check_in_audits
  ADD COLUMN IF NOT EXISTS action text NOT NULL DEFAULT 'edit',
  ALTER COLUMN old_ts DROP NOT NULL,
  ALTER COLUMN old_type DROP NOT NULL;

ALTER TABLE public.check_in_audits
  DROP CONSTRAINT IF EXISTS check_in_audits_action_check;
ALTER TABLE public.check_in_audits
  ADD CONSTRAINT check_in_audits_action_check CHECK (action IN ('edit','create'));

CREATE OR REPLACE FUNCTION public.add_check_in(
  _project_id uuid,
  _employee_id uuid,
  _ts timestamptz,
  _type text,
  _reason text
) RETURNS public.check_ins
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_row public.check_ins;
  v_emp_project uuid;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF _type NOT IN ('in','out') THEN
    RAISE EXCEPTION 'Invalid type: must be in or out';
  END IF;

  -- Permission: project owner or admin
  IF NOT EXISTS (SELECT 1 FROM public.projects p WHERE p.id = _project_id AND p.owner_id = v_user)
     AND NOT public.has_role(v_user, 'admin'::app_role) THEN
    RAISE EXCEPTION 'Not authorized';
  END IF;

  -- Verify employee belongs to a company in this project
  SELECT c.project_id INTO v_emp_project
  FROM public.employees e
  JOIN public.companies c ON c.id = e.company_id
  WHERE e.id = _employee_id;

  IF v_emp_project IS NULL OR v_emp_project <> _project_id THEN
    RAISE EXCEPTION 'Employee does not belong to this project';
  END IF;

  INSERT INTO public.check_ins(project_id, employee_id, ts, type)
  VALUES (_project_id, _employee_id, _ts, _type)
  RETURNING * INTO v_row;

  INSERT INTO public.check_in_audits(check_in_id, project_id, edited_by, old_ts, new_ts, old_type, new_type, reason, action)
  VALUES (v_row.id, _project_id, v_user, NULL, _ts, NULL, _type, COALESCE(_reason,''), 'create');

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION public.add_check_in(uuid, uuid, timestamptz, text, text) FROM public;
GRANT EXECUTE ON FUNCTION public.add_check_in(uuid, uuid, timestamptz, text, text) TO authenticated;
