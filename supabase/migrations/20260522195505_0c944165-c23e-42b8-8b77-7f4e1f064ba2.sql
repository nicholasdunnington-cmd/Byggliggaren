-- Drop the over-permissive public read policy on employees
DROP POLICY IF EXISTS "public read employees for checkin" ON public.employees;

-- Safe public view: only non-sensitive columns, only for active projects
CREATE OR REPLACE VIEW public.employees_public
WITH (security_invoker = off) AS
SELECT e.id, e.name, e.role, e.company_id
FROM public.employees e
JOIN public.companies c ON c.id = e.company_id
JOIN public.projects p ON p.id = c.project_id
WHERE p.active = true;

GRANT SELECT ON public.employees_public TO anon, authenticated;