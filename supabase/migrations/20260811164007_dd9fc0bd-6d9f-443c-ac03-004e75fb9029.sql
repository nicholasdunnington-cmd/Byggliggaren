CREATE TABLE public.recommendations (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  sender_user_id uuid NOT NULL,
  sender_email text NOT NULL,
  sender_name text NOT NULL DEFAULT '',
  recipient_email text NOT NULL,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(9), 'hex'),
  visit_count integer NOT NULL DEFAULT 0,
  first_visit_at timestamp with time zone,
  last_visit_at timestamp with time zone,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT ON public.recommendations TO authenticated;
GRANT ALL ON public.recommendations TO service_role;

ALTER TABLE public.recommendations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can insert own recommendations"
ON public.recommendations FOR INSERT TO authenticated
WITH CHECK (sender_user_id = auth.uid());

CREATE POLICY "Users can view own recommendations"
ON public.recommendations FOR SELECT TO authenticated
USING (sender_user_id = auth.uid());

CREATE POLICY "Admins can view all recommendations"
ON public.recommendations FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'::app_role));

CREATE INDEX idx_recommendations_created_at ON public.recommendations (created_at DESC);