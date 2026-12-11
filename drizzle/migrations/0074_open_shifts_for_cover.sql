ALTER TABLE public.shift_swaps ADD COLUMN IF NOT EXISTS open_by_manager boolean NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS shift_swaps_shift_status_idx ON public.shift_swaps (shift_id, status);

CREATE OR REPLACE FUNCTION public.open_shift_for_cover(_shift_id uuid, _note text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s public.shifts; nid uuid;
BEGIN
  SELECT * INTO s FROM public.shifts WHERE id = _shift_id;
  IF s.id IS NULL OR auth.uid() IS NULL OR NOT public.is_project_member(auth.uid(), s.project_id) THEN
    RAISE EXCEPTION 'Saknar behörighet'; END IF;
  IF NOT s.published THEN RAISE EXCEPTION 'Publicera passet innan det läggs ut som ledigt'; END IF;
  IF s.shift_date < (now() AT TIME ZONE 'Europe/Stockholm')::date THEN RAISE EXCEPTION 'Passet har redan varit'; END IF;
  IF EXISTS (SELECT 1 FROM public.shift_swaps WHERE shift_id = _shift_id AND status IN ('offered','accepted')) THEN
    RAISE EXCEPTION 'Passet är redan utlagt'; END IF;
  INSERT INTO public.shift_swaps(project_id, shift_id, from_employee_id, target_employee_id, note, open_by_manager)
  VALUES (s.project_id, s.id, s.employee_id, NULL, nullif(trim(coalesce(_note, '')), ''), true) RETURNING id INTO nid;
  RETURN nid;
END $function$;

CREATE OR REPLACE FUNCTION public.close_open_shift(_swap_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE sw public.shift_swaps;
BEGIN
  SELECT * INTO sw FROM public.shift_swaps WHERE id = _swap_id AND status = 'offered' AND open_by_manager;
  IF sw.id IS NULL THEN RAISE EXCEPTION 'Passet är inte längre utlagt'; END IF;
  IF auth.uid() IS NULL OR NOT public.is_project_member(auth.uid(), sw.project_id) THEN RAISE EXCEPTION 'Saknar behörighet'; END IF;
  UPDATE public.shift_swaps SET status = 'cancelled', decided_at = now(), decided_by = auth.uid() WHERE id = sw.id;
END $function$;

CREATE OR REPLACE FUNCTION public.accept_shift_swap(_swap_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE sw public.shift_swaps; s public.shifts; me uuid;
BEGIN
  SELECT * INTO sw FROM public.shift_swaps WHERE id = _swap_id AND status = 'offered' FOR UPDATE;
  IF sw.id IS NULL THEN RAISE EXCEPTION 'Förfrågan finns inte längre'; END IF;
  SELECT e.id INTO me FROM public.employees e JOIN public.companies c ON c.id = e.company_id
   WHERE e.id IN (SELECT public.my_employee_ids()) AND c.project_id = sw.project_id LIMIT 1;
  IF me IS NULL OR me = sw.from_employee_id THEN RAISE EXCEPTION 'Du kan inte ta detta pass'; END IF;
  IF sw.target_employee_id IS NOT NULL AND sw.target_employee_id <> me THEN RAISE EXCEPTION 'Passet är erbjudet till någon annan'; END IF;
  IF sw.open_by_manager THEN
    SELECT * INTO s FROM public.shifts WHERE id = sw.shift_id;
    IF EXISTS (SELECT 1 FROM public.shifts o WHERE o.employee_id = me AND o.shift_date = s.shift_date
               AND o.id <> s.id AND o.start_time < s.end_time AND o.end_time > s.start_time) THEN
      RAISE EXCEPTION 'Du har redan ett pass den tiden'; END IF;
    UPDATE public.shifts SET employee_id = me WHERE id = sw.shift_id;
    UPDATE public.shift_swaps SET to_employee_id = me, status = 'approved', decided_at = now() WHERE id = sw.id;
  ELSE
    UPDATE public.shift_swaps SET to_employee_id = me, status = 'accepted' WHERE id = sw.id;
  END IF;
END $function$;

CREATE OR REPLACE FUNCTION public.cancel_shift_swap(_swap_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  UPDATE public.shift_swaps SET status = 'cancelled', decided_at = now()
  WHERE id = _swap_id AND status IN ('offered','accepted') AND NOT open_by_manager
    AND from_employee_id IN (SELECT public.my_employee_ids());
END $function$;

DROP FUNCTION IF EXISTS public.get_my_shifts(date, date);
CREATE FUNCTION public.get_my_shifts(_from date, _to date)
 RETURNS TABLE(id uuid, project_id uuid, project_name text, employee_id uuid, employee_name text, shift_date date, start_time time without time zone, end_time time without time zone, department text, note text, is_mine boolean, swap_id uuid, swap_status text, swap_from uuid, swap_target uuid, swap_to uuid, swap_open boolean, swap_note text)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  WITH mine AS (SELECT public.my_employee_ids() AS eid),
  myproj AS (
    SELECT DISTINCT c.project_id FROM public.employees e JOIN public.companies c ON c.id = e.company_id
    WHERE e.id IN (SELECT eid FROM mine)
  )
  SELECT s.id, s.project_id, p.name, s.employee_id, e.name, s.shift_date, s.start_time, s.end_time,
    s.department, s.note, s.employee_id IN (SELECT eid FROM mine),
    sw.id, sw.status, sw.from_employee_id, sw.target_employee_id, sw.to_employee_id,
    coalesce(sw.open_by_manager, false), sw.note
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
$function$;

CREATE OR REPLACE FUNCTION public.notify_shift_swap_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE s public.shifts; pname text; label text; r record; taker text; giver text;
BEGIN
  BEGIN
    SELECT * INTO s FROM public.shifts WHERE id = NEW.shift_id;
    SELECT name INTO pname FROM public.projects WHERE id = NEW.project_id;
    IF s.id IS NULL OR pname IS NULL THEN RETURN NEW; END IF;
    label := to_char(s.shift_date, 'DD/MM') || ' kl. ' || to_char(s.start_time, 'HH24:MI') || '–' || to_char(s.end_time, 'HH24:MI');
    IF TG_OP = 'INSERT' AND NEW.status = 'offered' THEN
      FOR r IN
        SELECT DISTINCT public.employee_user_id(e.id) AS uid
        FROM public.employees e JOIN public.companies c ON c.id = e.company_id
        WHERE c.project_id = NEW.project_id AND e.id <> NEW.from_employee_id
          AND (NEW.target_employee_id IS NULL OR e.id = NEW.target_employee_id)
      LOOP
        IF r.uid IS NOT NULL AND r.uid IS DISTINCT FROM auth.uid() THEN
          PERFORM public.notify_user(r.uid, NEW.project_id, 'ledigt_pass', 'Ledigt pass ' || label, pname, '/mina-pass',
            'Lediga pass att ta', 'Flera pass är lediga på ' || pname || '.');
        END IF;
      END LOOP;
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'offered' AND NEW.status IN ('accepted','approved') THEN
      SELECT name INTO taker FROM public.employees WHERE id = NEW.to_employee_id;
      SELECT name INTO giver FROM public.employees WHERE id = NEW.from_employee_id;
      IF NEW.status = 'approved' THEN
        PERFORM public.notify_project_admins(NEW.project_id, 'passbyte', 'Ledigt pass taget ' || label,
          coalesce(taker, 'En kollega') || ' tar passet på ' || pname, '/projects/' || NEW.project_id || '/schema', auth.uid());
      ELSE
        PERFORM public.notify_project_admins(NEW.project_id, 'passbyte', 'Passbyte att godkänna ' || label,
          coalesce(giver, '—') || ' → ' || coalesce(taker, '—'), '/projects/' || NEW.project_id || '/schema', auth.uid());
      END IF;
    END IF;
  EXCEPTION WHEN OTHERS THEN NULL;
  END;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS shift_swaps_notify ON public.shift_swaps;
CREATE TRIGGER shift_swaps_notify AFTER INSERT OR UPDATE ON public.shift_swaps
  FOR EACH ROW EXECUTE FUNCTION public.notify_shift_swap_change();

REVOKE ALL ON FUNCTION public.open_shift_for_cover(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.close_open_shift(uuid) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_shifts(date, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.notify_shift_swap_change() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.open_shift_for_cover(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.close_open_shift(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_shifts(date, date) TO authenticated, service_role;