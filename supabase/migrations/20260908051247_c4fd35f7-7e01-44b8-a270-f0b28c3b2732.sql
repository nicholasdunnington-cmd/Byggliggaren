ALTER TABLE public.projects
  ADD COLUMN IF NOT EXISTS documents_addon_active boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS documents_addon_status text,
  ADD COLUMN IF NOT EXISTS documents_addon_subscription_id text,
  ADD COLUMN IF NOT EXISTS documents_addon_customer_id text,
  ADD COLUMN IF NOT EXISTS documents_addon_period_end timestamptz,
  ADD COLUMN IF NOT EXISTS documents_addon_cancel_at_period_end boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS documents_retention_until timestamptz;

CREATE TABLE IF NOT EXISTS public.project_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  subcontractor_id uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  storage_path text,
  original_filename text,
  mime_type text,
  file_size integer,
  uploaded_by uuid,
  uploaded_at timestamptz,
  visible_to_workers boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS project_documents_unique_type
  ON public.project_documents (project_id, document_type, COALESCE(subcontractor_id, '00000000-0000-0000-0000-000000000000'::uuid));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_documents TO authenticated;
GRANT ALL ON public.project_documents TO service_role;
ALTER TABLE public.project_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project admins can read documents" ON public.project_documents
  FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Project admins can insert documents" ON public.project_documents
  FOR INSERT TO authenticated
  WITH CHECK (public.is_project_member(auth.uid(), project_id));
CREATE POLICY "Project admins can update documents" ON public.project_documents
  FOR UPDATE TO authenticated
  USING (public.is_project_member(auth.uid(), project_id))
  WITH CHECK (public.is_project_member(auth.uid(), project_id));
CREATE POLICY "Project admins can delete documents" ON public.project_documents
  FOR DELETE TO authenticated
  USING (public.is_project_member(auth.uid(), project_id));

CREATE TRIGGER update_project_documents_updated_at
  BEFORE UPDATE ON public.project_documents
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE IF NOT EXISTS public.document_shares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by uuid NOT NULL,
  authority text NOT NULL,
  share_method text NOT NULL,
  recipient_email text,
  token text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.document_shares TO authenticated;
GRANT ALL ON public.document_shares TO service_role;
ALTER TABLE public.document_shares ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project admins can read shares" ON public.document_shares
  FOR SELECT TO authenticated
  USING (public.is_project_viewer(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Project admins can create shares" ON public.document_shares
  FOR INSERT TO authenticated
  WITH CHECK (public.is_project_member(auth.uid(), project_id) AND created_by = auth.uid());

CREATE TABLE IF NOT EXISTS public.document_share_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  share_id uuid NOT NULL REFERENCES public.document_shares(id) ON DELETE CASCADE,
  document_id uuid,
  document_type text NOT NULL,
  subcontractor_name text,
  storage_path text NOT NULL,
  original_filename text,
  mime_type text,
  file_size integer,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS document_share_items_share_idx ON public.document_share_items (share_id);

GRANT SELECT, INSERT ON public.document_share_items TO authenticated;
GRANT ALL ON public.document_share_items TO service_role;
ALTER TABLE public.document_share_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Project admins can read share items" ON public.document_share_items
  FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.document_shares s
    WHERE s.id = share_id
      AND (public.is_project_viewer(auth.uid(), s.project_id) OR public.has_role(auth.uid(), 'admin'::app_role))
  ));
CREATE POLICY "Project admins can create share items" ON public.document_share_items
  FOR INSERT TO authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.document_shares s
    WHERE s.id = share_id AND public.is_project_member(auth.uid(), s.project_id)
  ));