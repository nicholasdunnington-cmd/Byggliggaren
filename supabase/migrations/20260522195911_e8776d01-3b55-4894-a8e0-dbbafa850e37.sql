DROP POLICY IF EXISTS "public read by token" ON public.projects;

CREATE OR REPLACE FUNCTION public.get_project_by_token(_token text)
RETURNS TABLE (id uuid, name text, address text, qr_token text, active boolean)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.address, p.qr_token, p.active
  FROM public.projects p
  WHERE p.qr_token = _token
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_project_by_token(text) FROM public;
GRANT EXECUTE ON FUNCTION public.get_project_by_token(text) TO anon, authenticated;