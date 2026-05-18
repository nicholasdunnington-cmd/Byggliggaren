
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "users see own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "admins see all roles" ON public.user_roles
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Seed admin
INSERT INTO public.user_roles (user_id, role)
VALUES ('700b0aa0-ad0b-4134-8cce-3d4b82643afd', 'admin')
ON CONFLICT DO NOTHING;

-- Auto-grant admin to superuser email on signup
CREATE OR REPLACE FUNCTION public.grant_admin_to_superuser()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.email = 'nicholas.dunnington@gmail.com' THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_grant_admin
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.grant_admin_to_superuser();

-- Page views (analytics)
CREATE TABLE public.page_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  path TEXT NOT NULL,
  referrer TEXT,
  user_agent TEXT,
  country TEXT,
  city TEXT,
  user_id UUID,
  ts TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_page_views_ts ON public.page_views (ts DESC);
CREATE INDEX idx_page_views_session ON public.page_views (session_id);
CREATE INDEX idx_page_views_path ON public.page_views (path);

ALTER TABLE public.page_views ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can insert page_views" ON public.page_views
  FOR INSERT WITH CHECK (true);

CREATE POLICY "admins read page_views" ON public.page_views
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));

-- Page events (clicks, custom)
CREATE TABLE public.page_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  visitor_id TEXT NOT NULL,
  path TEXT NOT NULL,
  event_name TEXT NOT NULL,
  target TEXT,
  meta JSONB,
  user_id UUID,
  ts TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_page_events_ts ON public.page_events (ts DESC);
CREATE INDEX idx_page_events_session ON public.page_events (session_id);
CREATE INDEX idx_page_events_name ON public.page_events (event_name);

ALTER TABLE public.page_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anyone can insert page_events" ON public.page_events
  FOR INSERT WITH CHECK (true);

CREATE POLICY "admins read page_events" ON public.page_events
  FOR SELECT USING (public.has_role(auth.uid(), 'admin'));
