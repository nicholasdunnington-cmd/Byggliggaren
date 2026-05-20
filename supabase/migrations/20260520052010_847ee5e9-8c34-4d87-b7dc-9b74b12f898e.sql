-- Allow self-registration at QR check-in for active projects
CREATE POLICY "public self-register company for active project"
ON public.companies
FOR INSERT
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.id = companies.project_id AND p.active = true
  )
);

CREATE POLICY "public self-register employee for active project"
ON public.employees
FOR INSERT
TO public
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.companies c
    JOIN public.projects p ON p.id = c.project_id
    WHERE c.id = employees.company_id AND p.active = true
  )
);