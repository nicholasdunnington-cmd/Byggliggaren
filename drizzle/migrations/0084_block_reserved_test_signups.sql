CREATE OR REPLACE FUNCTION public.is_reserved_test_email(_email text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path TO 'public'
AS $$
  SELECT _email IS NOT NULL AND (
    split_part(lower(trim(_email)), '@', 2) ~ '(^|\.)example\.(com|org|net)$'
    OR split_part(lower(trim(_email)), '@', 2) ~ '(^|\.)(test|example|invalid|localhost)$'
  );
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  -- Reserved test domains can never receive mail; automated scanners use them to submit the sign-in form.
  IF public.is_reserved_test_email(NEW.email) THEN
    RAISE EXCEPTION 'Reserved test addresses cannot register' USING ERRCODE = 'check_violation';
  END IF;
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''));
  RETURN NEW;
END;
$function$;