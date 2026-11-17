ALTER TABLE public.pm_leads
  ADD COLUMN sni text,
  ADD COLUMN street text,
  ADD COLUMN post_nr text,
  ADD COLUMN kommun text,
  ADD COLUMN lan text,
  ADD COLUMN employees_class integer,
  ADD COLUMN email_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN phone_blocked boolean NOT NULL DEFAULT false,
  ADD COLUMN enriched_at timestamptz;
UPDATE public.pm_leads SET enriched_at = created_at WHERE source = 'scb' AND email IS NOT NULL;
CREATE INDEX pm_leads_pending_enrich_idx ON public.pm_leads (employees_class DESC NULLS LAST) WHERE enriched_at IS NULL AND cfar_nr IS NOT NULL;
CREATE INDEX pm_leads_status_idx ON public.pm_leads (status);
CREATE INDEX pm_leads_lan_idx ON public.pm_leads (lan);