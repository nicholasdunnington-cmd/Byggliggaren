ALTER TABLE public.user_notifications ADD COLUMN IF NOT EXISTS site_brand text;

CREATE OR REPLACE FUNCTION public.notify_user(_user uuid, _project uuid, _kind text, _title text, _body text, _url text, _merged_title text DEFAULT NULL, _merged_body text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE existing uuid; brand text;
BEGIN
  IF _user IS NULL THEN RETURN; END IF;
  IF _merged_title IS NOT NULL THEN
    SELECT id INTO existing FROM public.user_notifications
     WHERE user_id = _user AND kind = _kind AND project_id IS NOT DISTINCT FROM _project
       AND read_at IS NULL AND created_at > now() - interval '10 minutes'
     ORDER BY created_at DESC LIMIT 1;
    IF existing IS NOT NULL THEN
      UPDATE public.user_notifications SET title = _merged_title, body = coalesce(_merged_body, ''), created_at = now() WHERE id = existing;
      RETURN;
    END IF;
  END IF;
  IF _project IS NOT NULL THEN SELECT site_brand INTO brand FROM public.projects WHERE id = _project; END IF;
  INSERT INTO public.user_notifications(user_id, project_id, kind, title, body, url, site_brand)
  VALUES (_user, _project, _kind, left(_title, 200), left(coalesce(_body, ''), 400), coalesce(_url, '/projekt'), brand);
END; $$;