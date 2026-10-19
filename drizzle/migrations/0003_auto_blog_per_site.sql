ALTER TABLE public.auto_blog_posts ADD COLUMN IF NOT EXISTS site text NOT NULL DEFAULT 'byggliggaren';
ALTER TABLE public.auto_blog_keywords ADD COLUMN IF NOT EXISTS site text NOT NULL DEFAULT 'byggliggaren';
ALTER TABLE public.auto_blog_keywords DROP CONSTRAINT IF EXISTS auto_blog_keywords_keyword_key;
CREATE UNIQUE INDEX IF NOT EXISTS auto_blog_keywords_site_keyword_key ON public.auto_blog_keywords (site, keyword);
CREATE INDEX IF NOT EXISTS auto_blog_posts_site_idx ON public.auto_blog_posts (site, published_at DESC);

INSERT INTO public.auto_blog_keywords (site, keyword, industry, source) VALUES
('pizza','personalliggare pizzeria','restaurang','seed'),
('pizza','beställa personalliggare pizzeria','restaurang','seed'),
('pizza','personalliggare pizzeria krav','restaurang','seed'),
('pizza','kontrollavgift personalliggare pizzeria','restaurang','seed'),
('pizza','elektronisk personalliggare pizzeria','restaurang','seed'),
('pizza','personalliggare pizzeria app','restaurang','seed'),
('pizza','skatteverket kontrollbesök pizzeria','restaurang','seed'),
('pizza','personalliggare pizzeria pris','restaurang','seed'),
('pizza','personalliggare familjeföretag pizzeria','restaurang','seed'),
('pizza','personalliggare pizzeria extrapersonal','restaurang','seed'),
('pizza','personalliggare pizzeria flera språk','restaurang','seed'),
('pizza','starta pizzeria personalliggare','restaurang','seed'),
('pizza','personalliggare pizzabagare','restaurang','seed'),
('pizza','personalliggare pizzeria qr-kod','restaurang','seed'),
('personalloggen','stämpelklocka restaurang','restaurang','seed'),
('personalloggen','stämpelklocka café','restaurang','seed'),
('personalloggen','schemaläggning restaurang','restaurang','seed'),
('personalloggen','personalschema restaurang','restaurang','seed'),
('personalloggen','personalliggare restaurang','restaurang','seed'),
('personalloggen','personalliggare café','restaurang','seed'),
('personalloggen','tidrapportering restaurang','restaurang','seed'),
('personalloggen','digital stämpelklocka','restaurang','seed'),
('personalloggen','schema app restaurang','restaurang','seed'),
('personalloggen','byta pass restaurang','restaurang','seed'),
('personalloggen','attestera arbetade timmar','restaurang','seed'),
('personalloggen','personalliggare restaurang krav','restaurang','seed'),
('personalloggen','personalliggare bar','restaurang','seed'),
('personalloggen','bemanning restaurang schema','restaurang','seed'),
('personalloggen','kontrollavgift personalliggare restaurang','restaurang','seed')
ON CONFLICT (site, keyword) DO NOTHING;