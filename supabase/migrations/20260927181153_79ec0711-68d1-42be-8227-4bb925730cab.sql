CREATE TABLE public.auto_blog_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  excerpt text NOT NULL,
  keyword text NOT NULL,
  industry text,
  keywords text[] NOT NULL DEFAULT '{}',
  content jsonb NOT NULL DEFAULT '[]',
  faq jsonb NOT NULL DEFAULT '[]',
  status text NOT NULL DEFAULT 'published',
  published_at date NOT NULL DEFAULT current_date,
  ping_status text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.auto_blog_posts TO anon, authenticated;
GRANT ALL ON public.auto_blog_posts TO service_role;
ALTER TABLE public.auto_blog_posts ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone reads published auto posts" ON public.auto_blog_posts FOR SELECT TO anon, authenticated USING (status = 'published');
CREATE POLICY "Admins read all auto posts" ON public.auto_blog_posts FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.auto_blog_keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword text NOT NULL UNIQUE,
  industry text,
  source text NOT NULL DEFAULT 'manual',
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.auto_blog_keywords TO authenticated;
GRANT ALL ON public.auto_blog_keywords TO service_role;
ALTER TABLE public.auto_blog_keywords ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read keywords" ON public.auto_blog_keywords FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.auto_blog_keywords (keyword, industry, source) VALUES
('personalliggare restaurang krav','restaurang','seed'),
('personalliggare pizzeria','restaurang','seed'),
('personalliggare café','restaurang','seed'),
('personalliggare frisör regler','frisor','seed'),
('personalliggare skönhetssalong','frisor','seed'),
('personalliggare nagelsalong','frisor','seed'),
('personalliggare bilverkstad','fordonsservice','seed'),
('personalliggare däckverkstad','fordonsservice','seed'),
('personalliggare biltvätt','fordonsservice','seed'),
('personalliggare tvätteri','tvatteri','seed'),
('personalliggare livsmedelsgrossist','livsmedelsgrossist','seed'),
('personalliggare tobaksgrossist','livsmedelsgrossist','seed'),
('personalliggare byggarbetsplats','bygg','seed'),
('personalliggare underentreprenör','bygg','seed'),
('personalliggare elektriker','bygg','seed'),
('personalliggare vvs','bygg','seed'),
('personalliggare målare','bygg','seed'),
('personalliggare takläggare','bygg','seed'),
('personalliggare mark och anläggning','bygg','seed'),
('personalliggare brf renovering','bygg','seed'),
('kontrollavgift personalliggare','bygg','seed'),
('byggherre ansvar personalliggare','bygg','seed'),
('personalliggare inhyrd personal','bygg','seed'),
('personalliggare bemanningsföretag','bygg','seed'),
('personalliggare rot-avdrag','bygg','seed'),
('oannonserat kontrollbesök skatteverket','restaurang','seed');

SELECT cron.schedule(
  'auto-blog-daily',
  '0 5 * * *',
  $$
  SELECT net.http_post(
    url := 'https://byggliggaren.lovable.app/api/public/hooks/auto-blog',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);