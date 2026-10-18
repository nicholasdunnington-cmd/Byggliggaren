ALTER TABLE public.shifts ADD COLUMN IF NOT EXISTS department text NOT NULL DEFAULT 'Matsal';
ALTER TABLE public.shifts ADD COLUMN IF NOT EXISTS published boolean NOT NULL DEFAULT false;
UPDATE public.shifts SET published = true WHERE published = false;

CREATE TABLE public.shift_swaps (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  shift_id uuid NOT NULL REFERENCES public.shifts(id) ON DELETE CASCADE,
  from_employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  target_employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  to_employee_id uuid REFERENCES public.employees(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'offered',
  note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  decided_at timestamptz,
  decided_by uuid
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shift_swaps TO authenticated;
GRANT ALL ON public.shift_swaps TO service_role;
ALTER TABLE public.shift_swaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members manage swaps" ON public.shift_swaps FOR ALL TO authenticated
  USING (public.is_project_member(auth.uid(), project_id))
  WITH CHECK (public.is_project_member(auth.uid(), project_id));

CREATE TABLE public.timesheet_approvals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  scheduled_hours numeric NOT NULL DEFAULT 0,
  worked_hours numeric NOT NULL DEFAULT 0,
  approved_hours numeric NOT NULL DEFAULT 0,
  approved_by uuid,
  approved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (project_id, employee_id, week_start)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.timesheet_approvals TO authenticated;
GRANT ALL ON public.timesheet_approvals TO service_role;
ALTER TABLE public.timesheet_approvals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "members manage approvals" ON public.timesheet_approvals FOR ALL TO authenticated
  USING (public.is_project_member(auth.uid(), project_id))
  WITH CHECK (public.is_project_member(auth.uid(), project_id));

-- Staff (anställda) identified by their login email matching employees.email
CREATE OR REPLACE FUNCTION public.my_employee_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id FROM public.employees e
  JOIN public.companies c ON c.id = e.company_id
  JOIN public.projects p ON p.id = c.project_id
  WHERE p.site_brand = 'personalloggen'
    AND e.email <> ''
    AND lower(e.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

CREATE OR REPLACE FUNCTION public.get_my_shifts(_from date, _to date)
RETURNS TABLE(id uuid, project_id uuid, project_name text, employee_id uuid, employee_name text,
  shift_date date, start_time time, end_time time, department text, note text, is_mine boolean,
  swap_id uuid, swap_status text, swap_from uuid, swap_target uuid, swap_to uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  WITH mine AS (SELECT public.my_employee_ids() AS eid),
  myproj AS (
    SELECT DISTINCT c.project_id FROM public.employees e JOIN public.companies c ON c.id = e.company_id
    WHERE e.id IN (SELECT eid FROM mine)
  )
  SELECT s.id, s.project_id, p.name, s.employee_id, e.name, s.shift_date, s.start_time, s.end_time,
    s.department, s.note, s.employee_id IN (SELECT eid FROM mine),
    sw.id, sw.status, sw.from_employee_id, sw.target_employee_id, sw.to_employee_id
  FROM public.shifts s
  JOIN public.projects p ON p.id = s.project_id
  JOIN public.employees e ON e.id = s.employee_id
  LEFT JOIN LATERAL (
    SELECT * FROM public.shift_swaps x WHERE x.shift_id = s.id AND x.status IN ('offered','accepted')
    ORDER BY x.created_at DESC LIMIT 1
  ) sw ON true
  WHERE s.published AND s.project_id IN (SELECT project_id FROM myproj)
    AND s.shift_date BETWEEN _from AND _to
    AND (s.employee_id IN (SELECT eid FROM mine)
         OR (sw.id IS NOT NULL AND sw.status = 'offered'
             AND (sw.target_employee_id IS NULL OR sw.target_employee_id IN (SELECT eid FROM mine))))
  ORDER BY s.shift_date, s.start_time
$$;

CREATE OR REPLACE FUNCTION public.get_my_colleagues()
RETURNS TABLE(id uuid, name text, project_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT e.id, e.name, c.project_id FROM public.employees e JOIN public.companies c ON c.id = e.company_id
  WHERE c.project_id IN (
    SELECT c2.project_id FROM public.employees e2 JOIN public.companies c2 ON c2.id = e2.company_id
    WHERE e2.id IN (SELECT public.my_employee_ids()))
  AND e.id NOT IN (SELECT public.my_employee_ids())
  ORDER BY e.name
$$;

CREATE OR REPLACE FUNCTION public.offer_shift_swap(_shift_id uuid, _target uuid, _note text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.shifts; nid uuid;
BEGIN
  SELECT * INTO s FROM public.shifts WHERE id = _shift_id;
  IF s.id IS NULL OR s.employee_id NOT IN (SELECT public.my_employee_ids()) THEN RAISE EXCEPTION 'Inte ditt pass'; END IF;
  IF EXISTS (SELECT 1 FROM public.shift_swaps WHERE shift_id = _shift_id AND status IN ('offered','accepted')) THEN
    RAISE EXCEPTION 'Passet är redan erbjudet'; END IF;
  INSERT INTO public.shift_swaps(project_id, shift_id, from_employee_id, target_employee_id, note)
  VALUES (s.project_id, s.id, s.employee_id, _target, nullif(trim(_note), '')) RETURNING id INTO nid;
  RETURN nid;
END $$;

CREATE OR REPLACE FUNCTION public.accept_shift_swap(_swap_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sw public.shift_swaps; me uuid;
BEGIN
  SELECT * INTO sw FROM public.shift_swaps WHERE id = _swap_id AND status = 'offered';
  IF sw.id IS NULL THEN RAISE EXCEPTION 'Förfrågan finns inte längre'; END IF;
  SELECT e.id INTO me FROM public.employees e JOIN public.companies c ON c.id = e.company_id
   WHERE e.id IN (SELECT public.my_employee_ids()) AND c.project_id = sw.project_id LIMIT 1;
  IF me IS NULL OR me = sw.from_employee_id THEN RAISE EXCEPTION 'Du kan inte ta detta pass'; END IF;
  IF sw.target_employee_id IS NOT NULL AND sw.target_employee_id <> me THEN RAISE EXCEPTION 'Passet är erbjudet till någon annan'; END IF;
  UPDATE public.shift_swaps SET to_employee_id = me, status = 'accepted' WHERE id = sw.id;
END $$;

CREATE OR REPLACE FUNCTION public.cancel_shift_swap(_swap_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  UPDATE public.shift_swaps SET status = 'cancelled', decided_at = now()
  WHERE id = _swap_id AND status IN ('offered','accepted') AND from_employee_id IN (SELECT public.my_employee_ids());
END $$;

CREATE OR REPLACE FUNCTION public.decide_shift_swap(_swap_id uuid, _approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE sw public.shift_swaps;
BEGIN
  SELECT * INTO sw FROM public.shift_swaps WHERE id = _swap_id AND status = 'accepted';
  IF sw.id IS NULL THEN RAISE EXCEPTION 'Förfrågan är inte redo att godkännas'; END IF;
  IF NOT public.is_project_member(auth.uid(), sw.project_id) THEN RAISE EXCEPTION 'Saknar behörighet'; END IF;
  IF _approve THEN
    UPDATE public.shifts SET employee_id = sw.to_employee_id WHERE id = sw.shift_id;
    UPDATE public.shift_swaps SET status = 'approved', decided_at = now(), decided_by = auth.uid() WHERE id = sw.id;
  ELSE
    UPDATE public.shift_swaps SET status = 'rejected', decided_at = now(), decided_by = auth.uid() WHERE id = sw.id;
  END IF;
END $$;

REVOKE ALL ON FUNCTION public.my_employee_ids(), public.get_my_shifts(date,date), public.get_my_colleagues(),
  public.offer_shift_swap(uuid,uuid,text), public.accept_shift_swap(uuid), public.cancel_shift_swap(uuid),
  public.decide_shift_swap(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_employee_ids(), public.get_my_shifts(date,date), public.get_my_colleagues(),
  public.offer_shift_swap(uuid,uuid,text), public.accept_shift_swap(uuid), public.cancel_shift_swap(uuid),
  public.decide_shift_swap(uuid,boolean) TO authenticated;