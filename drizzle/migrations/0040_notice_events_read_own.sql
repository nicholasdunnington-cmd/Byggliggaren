CREATE POLICY "Users read own notice events" ON public.notice_events
  FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE INDEX IF NOT EXISTS notice_events_user_notice_idx ON public.notice_events (user_id, notice_id, ts DESC);