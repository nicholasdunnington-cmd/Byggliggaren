ALTER TABLE public.accounting_leads
  ADD COLUMN website text,
  ADD COLUMN email_source text,
  ADD COLUMN google_checked_at timestamptz;

CREATE TABLE public.accounting_google_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  apify_run_id text NOT NULL,
  status text NOT NULL DEFAULT 'running',
  terms jsonb NOT NULL DEFAULT '{}'::jsonb,
  searched integer NOT NULL DEFAULT 0,
  found integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  finished_at timestamptz
);
GRANT SELECT ON public.accounting_google_runs TO authenticated;
GRANT ALL ON public.accounting_google_runs TO service_role;
ALTER TABLE public.accounting_google_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read accounting google runs" ON public.accounting_google_runs FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE INDEX accounting_google_runs_status_idx ON public.accounting_google_runs (status);
CREATE INDEX accounting_leads_google_pending_idx ON public.accounting_leads (employees_class DESC NULLS LAST)
  WHERE email IS NULL AND google_checked_at IS NULL AND NOT email_blocked;