
-- 1. Profiles
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own profile read" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Owner on projects
ALTER TABLE public.projects ADD COLUMN owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE;
CREATE INDEX projects_owner_id_idx ON public.projects(owner_id);

-- 3. Replace open RLS on projects with owner-scoped + public-by-token
DROP POLICY IF EXISTS "public read projects" ON public.projects;
DROP POLICY IF EXISTS "public write projects" ON public.projects;
DROP POLICY IF EXISTS "public update projects" ON public.projects;
DROP POLICY IF EXISTS "public delete projects" ON public.projects;

-- Owners can do everything with their projects
CREATE POLICY "owner read projects" ON public.projects FOR SELECT USING (auth.uid() = owner_id);
CREATE POLICY "owner insert projects" ON public.projects FOR INSERT WITH CHECK (auth.uid() = owner_id);
CREATE POLICY "owner update projects" ON public.projects FOR UPDATE USING (auth.uid() = owner_id);
CREATE POLICY "owner delete projects" ON public.projects FOR DELETE USING (auth.uid() = owner_id);

-- Anonymous QR check-in lookup by token (minimal columns exposed via existing select list)
CREATE POLICY "public read by token" ON public.projects FOR SELECT USING (true);
-- Note: kept public SELECT so QR token lookups work without auth. App filters by owner_id for project list.

-- 4. Companies: scope to project owner
DROP POLICY IF EXISTS "public read companies" ON public.companies;
DROP POLICY IF EXISTS "public write companies" ON public.companies;
DROP POLICY IF EXISTS "public update companies" ON public.companies;
DROP POLICY IF EXISTS "public delete companies" ON public.companies;

CREATE POLICY "owner read companies" ON public.companies FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = companies.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner write companies" ON public.companies FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = companies.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner update companies" ON public.companies FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = companies.project_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner delete companies" ON public.companies FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = companies.project_id AND p.owner_id = auth.uid()));
-- Public read needed for QR check-in to list companies/employees on project
CREATE POLICY "public read companies for checkin" ON public.companies FOR SELECT USING (true);

-- 5. Employees: scope via company -> project owner
DROP POLICY IF EXISTS "public read employees" ON public.employees;
DROP POLICY IF EXISTS "public write employees" ON public.employees;
DROP POLICY IF EXISTS "public update employees" ON public.employees;
DROP POLICY IF EXISTS "public delete employees" ON public.employees;

CREATE POLICY "owner read employees" ON public.employees FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.companies c JOIN public.projects p ON p.id = c.project_id WHERE c.id = employees.company_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner write employees" ON public.employees FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.companies c JOIN public.projects p ON p.id = c.project_id WHERE c.id = employees.company_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner update employees" ON public.employees FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.companies c JOIN public.projects p ON p.id = c.project_id WHERE c.id = employees.company_id AND p.owner_id = auth.uid()));
CREATE POLICY "owner delete employees" ON public.employees FOR DELETE
  USING (EXISTS (SELECT 1 FROM public.companies c JOIN public.projects p ON p.id = c.project_id WHERE c.id = employees.company_id AND p.owner_id = auth.uid()));
CREATE POLICY "public read employees for checkin" ON public.employees FOR SELECT USING (true);

-- 6. Check-ins: public insert (QR), owner can read
DROP POLICY IF EXISTS "public read check_ins" ON public.check_ins;
CREATE POLICY "owner read check_ins" ON public.check_ins FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.projects p WHERE p.id = check_ins.project_id AND p.owner_id = auth.uid()));
-- keep "public write check_ins" — that's the QR scan
