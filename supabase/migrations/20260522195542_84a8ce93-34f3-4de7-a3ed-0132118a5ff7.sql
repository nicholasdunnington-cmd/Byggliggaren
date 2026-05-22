DROP VIEW IF EXISTS public.employees_public;

-- Re-add a scoped public read policy (only active projects, not USING(true))
CREATE POLICY "public read employees for active checkin"
ON public.employees
FOR SELECT
TO anon, authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.companies c
    JOIN public.projects p ON p.id = c.project_id
    WHERE c.id = employees.company_id AND p.active = true
  )
);

-- Column-level security: hide personnummer and phone from anon
REVOKE SELECT ON public.employees FROM anon;
GRANT SELECT (id, name, role, company_id, created_at) ON public.employees TO anon;