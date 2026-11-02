CREATE OR REPLACE FUNCTION public.enforce_construction_editorial_policy()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE content_text text;
BEGIN
  IF NEW.site <> 'byggliggaren' THEN RETURN NEW; END IF;
  IF TG_TABLE_NAME = 'auto_blog_posts' THEN
    IF NEW.status <> 'published' THEN RETURN NEW; END IF;
  END IF;
  content_text := lower(to_jsonb(NEW)::text);
  IF content_text ~ '(info[ .-]*bri(c|ck|k)|smart[ .-]*dok|personalkollen|\mnuba\M|chronox|timekeeper|bygglet|fieldly|flowa|hantverksdata|struqtur|byggsamordnaren|workbuster|quinyx|tidomat|msite|next[ .-]*project|entre[ .-]*office|konkurrent|prisjämförelse|billigast|rangordna|snabbast.{0,40}väx|jämför.{0,100}(leverantör|personalliggare|system|lösning|alternativ)|(bäst|bästa).{0,50}personalliggare|e[ .-]*liggare[.]se|elektronisk[ .-]*personalliggare[.]se)' THEN
    RAISE EXCEPTION 'Byggliggaren publicerar inte konkurrentnamn, leverantörsjämförelser eller marknadsrankningar.' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END; $$;
REVOKE ALL ON FUNCTION public.enforce_construction_editorial_policy() FROM PUBLIC, anon, authenticated;