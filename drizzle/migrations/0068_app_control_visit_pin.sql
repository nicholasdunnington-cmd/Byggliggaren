CREATE TABLE public.control_access_pins (
 request_id uuid PRIMARY KEY REFERENCES public.control_access_requests(id) ON DELETE CASCADE,
 pin_hash text NOT NULL,
 issued_by uuid NOT NULL,
 expires_at timestamptz NOT NULL,
 attempts integer NOT NULL DEFAULT 0 CHECK (attempts BETWEEN 0 AND 5),
 consumed_at timestamptz
);
GRANT ALL ON public.control_access_pins TO service_role;
ALTER TABLE public.control_access_pins ENABLE ROW LEVEL SECURITY;

CREATE FUNCTION public.issue_control_access_pin(_request uuid, _actor uuid, _hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.control_access_requests%ROWTYPE;
BEGIN
 SELECT * INTO r FROM public.control_access_requests WHERE id = _request FOR UPDATE;
 IF NOT FOUND OR r.status <> 'pending' OR r.created_at <= now() - interval '2 hours'
 OR NOT public.is_project_attendance_admin(_actor, r.project_id)
 OR NOT EXISTS (SELECT 1 FROM public.projects WHERE id = r.project_id AND site_brand = 'byggliggaren') THEN RETURN false; END IF;
 INSERT INTO public.control_access_pins(request_id,pin_hash,issued_by,expires_at)
 VALUES (_request,_hash,_actor,now() + interval '10 minutes')
 ON CONFLICT (request_id) DO UPDATE SET pin_hash = EXCLUDED.pin_hash, issued_by = EXCLUDED.issued_by,
 expires_at = EXCLUDED.expires_at WHERE control_access_pins.consumed_at IS NULL AND control_access_pins.attempts < 5;
 RETURN FOUND;
END $$;
REVOKE ALL ON FUNCTION public.issue_control_access_pin(uuid,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.issue_control_access_pin(uuid,uuid,text) TO service_role;

CREATE FUNCTION public.redeem_control_access_pin(_request uuid, _viewer_hash text, _pin_hash text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE r public.control_access_requests%ROWTYPE; p public.control_access_pins%ROWTYPE;
BEGIN
 SELECT * INTO r FROM public.control_access_requests WHERE id = _request FOR UPDATE;
 IF NOT FOUND OR r.viewer_key_hash <> _viewer_hash OR r.status <> 'pending' OR r.created_at <= now() - interval '2 hours' THEN RETURN false; END IF;
 SELECT * INTO p FROM public.control_access_pins WHERE request_id = _request FOR UPDATE;
 IF NOT FOUND OR p.consumed_at IS NOT NULL OR p.expires_at <= now() OR p.attempts >= 5 THEN RETURN false; END IF;
 UPDATE public.control_access_pins SET attempts = attempts + 1 WHERE request_id = _request;
 IF p.pin_hash <> _pin_hash THEN RETURN false; END IF;
 UPDATE public.control_access_requests SET status = 'approved', decided_at = now(), decided_by = p.issued_by,
 decided_via = 'app', expires_at = now() + interval '2 hours' WHERE id = _request;
 UPDATE public.control_access_pins SET consumed_at = now() WHERE request_id = _request;
 RETURN true;
END $$;
REVOKE ALL ON FUNCTION public.redeem_control_access_pin(uuid,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_control_access_pin(uuid,text,text) TO service_role;