CREATE TABLE public.outreach_optouts (
  email text PRIMARY KEY CHECK (email = lower(email)),
  sender text NOT NULL,
  received_at timestamptz,
  subject text NOT NULL DEFAULT '',
  matched text NOT NULL DEFAULT '',
  leads_updated integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.outreach_optouts TO authenticated;
GRANT ALL ON public.outreach_optouts TO service_role;
ALTER TABLE public.outreach_optouts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read outreach optouts" ON public.outreach_optouts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));

CREATE TABLE public.outreach_inbox_state (
  sender text PRIMARY KEY,
  uid_validity bigint NOT NULL,
  last_uid bigint NOT NULL DEFAULT 0,
  checked_at timestamptz NOT NULL DEFAULT now(),
  last_error text
);
GRANT SELECT ON public.outreach_inbox_state TO authenticated;
GRANT ALL ON public.outreach_inbox_state TO service_role;
ALTER TABLE public.outreach_inbox_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read outreach inbox state" ON public.outreach_inbox_state FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'::public.app_role));