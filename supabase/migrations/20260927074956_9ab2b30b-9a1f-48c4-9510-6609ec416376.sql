CREATE TABLE public.notice_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notice_id text NOT NULL,
  event text NOT NULL,
  user_id uuid NOT NULL DEFAULT auth.uid(),
  project_id uuid,
  meta jsonb,
  ts timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.notice_events TO authenticated;
GRANT ALL ON public.notice_events TO service_role;
ALTER TABLE public.notice_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users log own notice events" ON public.notice_events
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "Admins read notice events" ON public.notice_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX notice_events_ts_idx ON public.notice_events (ts DESC);
CREATE INDEX notice_events_project_idx ON public.notice_events (project_id);