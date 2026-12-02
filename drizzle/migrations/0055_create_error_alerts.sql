CREATE TABLE public.error_alerts (
  fingerprint text NOT NULL,
  day date NOT NULL,
  title text NOT NULL,
  error_log_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (fingerprint, day)
);
GRANT ALL ON public.error_alerts TO service_role;
ALTER TABLE public.error_alerts ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.error_alerts IS 'One row per critical error type and day; service-role only, used to send at most one alert email per type per day.';