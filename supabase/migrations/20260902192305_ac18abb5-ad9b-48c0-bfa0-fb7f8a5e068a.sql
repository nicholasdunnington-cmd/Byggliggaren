CREATE TABLE public.bokio_connections (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  access_token text NOT NULL,
  refresh_token text NOT NULL,
  tenant_id text NOT NULL,
  expires_at timestamptz NOT NULL,
  scopes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.bokio_connections TO service_role;
ALTER TABLE public.bokio_connections ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bokio_oauth_states (
  state text PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid REFERENCES public.projects(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.bokio_oauth_states TO service_role;
ALTER TABLE public.bokio_oauth_states ENABLE ROW LEVEL SECURITY;

CREATE TABLE public.bokio_exports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL,
  period_start date NOT NULL,
  period_end date NOT NULL,
  rows_count integer NOT NULL DEFAULT 0,
  result jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.bokio_exports TO authenticated;
GRANT ALL ON public.bokio_exports TO service_role;
ALTER TABLE public.bokio_exports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners can view their bokio exports"
ON public.bokio_exports FOR SELECT TO authenticated
USING (user_id = auth.uid() OR public.is_project_owner(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX bokio_exports_project_idx ON public.bokio_exports(project_id, created_at DESC);