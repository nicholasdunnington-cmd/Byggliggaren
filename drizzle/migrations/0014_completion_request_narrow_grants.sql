REVOKE ALL ON public.worker_completion_requests FROM anon;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.worker_completion_requests FROM authenticated;
GRANT SELECT ON public.worker_completion_requests TO authenticated;
GRANT ALL ON public.worker_completion_requests TO service_role;