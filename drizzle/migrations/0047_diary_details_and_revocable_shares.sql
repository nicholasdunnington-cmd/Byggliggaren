ALTER TABLE public.project_diary_entries ADD COLUMN incidents text NOT NULL DEFAULT '', ADD COLUMN instructions text NOT NULL DEFAULT '', ADD COLUMN deliveries text NOT NULL DEFAULT '';
CREATE TABLE public.project_diary_shares (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, token_hash text NOT NULL UNIQUE, recipient text NOT NULL DEFAULT '', include_incidents boolean NOT NULL DEFAULT false, expires_at timestamptz NOT NULL, revoked_at timestamptz, created_by uuid NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.project_diary_shares TO authenticated;
GRANT ALL ON public.project_diary_shares TO service_role;
ALTER TABLE public.project_diary_shares ENABLE ROW LEVEL SECURITY;
CREATE POLICY diary_share_admin_read ON public.project_diary_shares FOR SELECT TO authenticated USING (public.is_project_attendance_admin(auth.uid(),project_id));
CREATE INDEX diary_shares_project ON public.project_diary_shares(project_id,created_at DESC);