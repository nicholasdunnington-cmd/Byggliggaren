DROP INDEX public.outreach_queue_email_pending_uidx;
CREATE UNIQUE INDEX outreach_queue_email_pending_uidx ON public.outreach_queue (lower(to_email), mail_type)
  WHERE status IN ('planerad','skickar');
