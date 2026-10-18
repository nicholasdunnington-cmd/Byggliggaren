CREATE TABLE public.shifts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  employee_id uuid NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  shift_date date NOT NULL,
  start_time time NOT NULL,
  end_time time NOT NULL,
  note text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_shifts_project_date ON public.shifts(project_id, shift_date);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shifts TO authenticated;
GRANT ALL ON public.shifts TO service_role;
ALTER TABLE public.shifts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "member read shifts via membership" ON public.shifts FOR SELECT USING (is_project_member(auth.uid(), project_id));
CREATE POLICY "member write shifts via membership" ON public.shifts FOR INSERT WITH CHECK (is_project_member(auth.uid(), project_id));
CREATE POLICY "member update shifts via membership" ON public.shifts FOR UPDATE USING (is_project_member(auth.uid(), project_id));
CREATE POLICY "member delete shifts via membership" ON public.shifts FOR DELETE USING (is_project_member(auth.uid(), project_id));
CREATE POLICY "owner read shifts" ON public.shifts FOR SELECT USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = shifts.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner write shifts" ON public.shifts FOR INSERT WITH CHECK (EXISTS (SELECT 1 FROM projects p WHERE p.id = shifts.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner update shifts" ON public.shifts FOR UPDATE USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = shifts.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner delete shifts" ON public.shifts FOR DELETE USING (EXISTS (SELECT 1 FROM projects p WHERE p.id = shifts.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "viewer read shifts" ON public.shifts FOR SELECT USING (is_project_viewer(auth.uid(), project_id));