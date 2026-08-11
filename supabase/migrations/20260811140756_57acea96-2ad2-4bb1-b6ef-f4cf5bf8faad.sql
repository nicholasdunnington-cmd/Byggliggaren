select cron.schedule(
  'auto-checkout-every-15min',
  '*/15 * * * *',
  $$
  SELECT net.http_post(
    url := 'https://byggliggaren.lovable.app/api/public/hooks/auto-checkout',
    headers := '{"Content-Type":"application/json"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);