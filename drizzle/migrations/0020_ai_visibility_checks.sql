CREATE TABLE public.ai_visibility_checks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id text NOT NULL CHECK (length(question_id) BETWEEN 1 AND 80),
  engine text NOT NULL CHECK (engine IN ('chatgpt','claude','perplexity','gemini')),
  mentioned boolean NOT NULL,
  note text CHECK (note IS NULL OR length(note) <= 500),
  checked_by uuid NOT NULL DEFAULT auth.uid(),
  checked_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_visibility_checks_question_idx ON public.ai_visibility_checks (question_id, checked_at DESC);
GRANT SELECT, INSERT, DELETE ON public.ai_visibility_checks TO authenticated;
GRANT ALL ON public.ai_visibility_checks TO service_role;
ALTER TABLE public.ai_visibility_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Superadmin reads AI visibility checks" ON public.ai_visibility_checks FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Superadmin records AI visibility checks" ON public.ai_visibility_checks FOR INSERT TO authenticated WITH CHECK (checked_by = auth.uid() AND public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Superadmin removes AI visibility checks" ON public.ai_visibility_checks FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));