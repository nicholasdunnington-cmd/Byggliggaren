CREATE TABLE public.ek_approval_notices (
  item_id uuid PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
COMMENT ON TABLE public.ek_approval_notices IS 'One row per approved Entreprenadkoll agreement or addition whose owner has been mailed; written by the server only.';
ALTER TABLE public.ek_approval_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.ek_approval_notices FROM anon, authenticated;
GRANT ALL ON public.ek_approval_notices TO service_role;