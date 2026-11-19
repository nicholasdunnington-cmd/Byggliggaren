CREATE OR REPLACE FUNCTION public.public_org_nr(_nr text)
RETURNS text LANGUAGE sql IMMUTABLE SET search_path TO 'public', 'pg_temp' AS $$
  SELECT CASE
    WHEN _nr IS NULL THEN NULL
    WHEN length(regexp_replace(_nr, '\D', '', 'g')) = 12 AND left(regexp_replace(_nr, '\D', '', 'g'), 2) IN ('19', '20') THEN NULL
    WHEN length(regexp_replace(_nr, '\D', '', 'g')) >= 10 AND substr(right(regexp_replace(_nr, '\D', '', 'g'), 10), 3, 1) IN ('0', '1') THEN NULL
    WHEN length(regexp_replace(_nr, '\D', '', 'g')) < 10 THEN NULL
    ELSE _nr END
$$;

CREATE OR REPLACE FUNCTION public.scb_invite_open(_token text)
 RETURNS TABLE(name text, company_name text, street text, post_nr text, city text, pe_org_nr text, email text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.scb_establishments e SET invite_opened_at = now()
    WHERE e.invite_token = _token AND e.invite_opened_at IS NULL;
  RETURN QUERY
    SELECT e.name, e.company_name, e.street, e.post_nr, e.city, public.public_org_nr(e.pe_org_nr),
           CASE WHEN e.email_blocked THEN NULL ELSE e.email END
    FROM public.scb_establishments e WHERE e.invite_token = _token;
END; $function$;

CREATE OR REPLACE FUNCTION public.workshop_invite_open(_token text)
 RETURNS TABLE(name text, company_name text, street text, post_nr text, city text, pe_org_nr text, email text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.scb_workshops w SET invite_opened_at = now() WHERE w.invite_token = _token AND w.invite_opened_at IS NULL;
  RETURN QUERY SELECT w.name, w.company_name, w.street, w.post_nr, w.city, public.public_org_nr(w.pe_org_nr),
    CASE WHEN w.email_blocked THEN NULL ELSE w.email END
    FROM public.scb_workshops w WHERE w.invite_token = _token;
END; $function$;

CREATE OR REPLACE FUNCTION public.permit_invite_open(_token text)
 RETURNS TABLE(fastighet text, kommun text, owner_name text, org_nr text, email text)
 LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public', 'pg_temp'
AS $function$
BEGIN
  IF _token IS NULL OR _token !~ '^[0-9a-f]{32}$' THEN RETURN; END IF;
  UPDATE public.building_permits p SET invite_opened_at = now()
    WHERE p.invite_token = _token AND p.stage = 'klar' AND p.invite_opened_at IS NULL;
  RETURN QUERY SELECT p.fastighet, p.kommun, p.owner_name, public.public_org_nr(p.org_nr), p.email
    FROM public.building_permits p WHERE p.invite_token = _token AND p.stage = 'klar';
END; $function$;