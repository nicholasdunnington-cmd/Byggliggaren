CREATE TABLE public.worker_completion_reminders (
 project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
 employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
 last_reminded_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY (project_id, employee_id)
);
GRANT SELECT ON public.worker_completion_reminders TO authenticated;
GRANT ALL ON public.worker_completion_reminders TO service_role;
ALTER TABLE public.worker_completion_reminders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Project attendance admins read completion reminders" ON public.worker_completion_reminders FOR SELECT TO authenticated USING (public.is_project_attendance_admin(auth.uid(), project_id));
COMMENT ON TABLE public.worker_completion_reminders IS 'Latest actually displayed worker completion reminder; no historical timestamps inferred.';