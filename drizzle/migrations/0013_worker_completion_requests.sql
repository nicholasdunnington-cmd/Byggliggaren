CREATE TABLE public.worker_completion_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
 proposed_name text NOT NULL,
 proposed_identity text NOT NULL DEFAULT '',
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 created_at timestamptz NOT NULL DEFAULT now(),
 reviewed_at timestamptz,
 reviewed_by uuid,
 CONSTRAINT completion_name_length CHECK(length(proposed_name) BETWEEN 1 AND 200),
 CONSTRAINT completion_identity_length CHECK(length(proposed_identity) <= 50)
);
GRANT SELECT ON public.worker_completion_requests TO authenticated;
GRANT ALL ON public.worker_completion_requests TO service_role;
ALTER TABLE public.worker_completion_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Project admins read completion requests" ON public.worker_completion_requests FOR SELECT TO authenticated USING(public.is_project_attendance_admin(auth.uid(),project_id));
CREATE UNIQUE INDEX worker_completion_pending ON public.worker_completion_requests(employee_id) WHERE status='pending';
CREATE FUNCTION public.review_worker_completion(_request uuid, _approve boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE r public.worker_completion_requests;
BEGIN
 SELECT * INTO r FROM public.worker_completion_requests WHERE id=_request FOR UPDATE;
 IF NOT FOUND OR NOT public.is_project_attendance_admin(auth.uid(),r.project_id) THEN RAISE EXCEPTION 'Endast projektadministratörer har behörighet'; END IF;
 IF r.status <> 'pending' THEN RAISE EXCEPTION 'Förslaget har redan granskats'; END IF;
 IF _approve THEN
 UPDATE public.employees SET name=r.proposed_name, personal_number=CASE WHEN btrim(r.proposed_identity)='' THEN personal_number ELSE r.proposed_identity END WHERE id=r.employee_id AND company_id IN(SELECT id FROM public.companies WHERE project_id=r.project_id);
 IF NOT FOUND THEN RAISE EXCEPTION 'Personen tillhör inte projektet'; END IF;
 END IF;
 UPDATE public.worker_completion_requests SET status=CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,reviewed_at=now(),reviewed_by=auth.uid() WHERE id=r.id;
END; $$;
REVOKE ALL ON FUNCTION public.review_worker_completion(uuid,boolean) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.review_worker_completion(uuid,boolean) TO authenticated;
