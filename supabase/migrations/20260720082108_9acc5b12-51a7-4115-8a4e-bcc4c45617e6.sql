
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Unschedule previous versions if any
DO $$
BEGIN
  PERFORM cron.unschedule('send-activation-reminders');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

DO $$
BEGIN
  PERFORM cron.unschedule('send-project-activation-reminders');
EXCEPTION WHEN OTHERS THEN NULL;
END $$;

SELECT cron.schedule(
  'send-activation-reminders',
  '0 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://byggliggaren.lovable.app/api/public/hooks/send-activation-reminders',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxheHFvc2FuZnpodXRweXFuc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwNDE5ODcsImV4cCI6MjA5NDYxNzk4N30.ZSNFmJYmQVCgrSHv-5nUK7p3B5hlL14P9xPEMZzjZhU"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);

SELECT cron.schedule(
  'send-project-activation-reminders',
  '15 9 * * *',
  $$
  SELECT net.http_post(
    url := 'https://byggliggaren.lovable.app/api/public/hooks/send-project-activation-reminders',
    headers := '{"Content-Type":"application/json","apikey":"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImxheHFvc2FuZnpodXRweXFuc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwNDE5ODcsImV4cCI6MjA5NDYxNzk4N30.ZSNFmJYmQVCgrSHv-5nUK7p3B5hlL14P9xPEMZzjZhU"}'::jsonb,
    body := '{}'::jsonb
  );
  $$
);
