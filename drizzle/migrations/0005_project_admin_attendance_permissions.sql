CREATE OR REPLACE FUNCTION public.is_project_attendance_admin(_user uuid, _project uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.projects WHERE id=_project AND owner_id=_user) OR EXISTS(SELECT 1 FROM public.project_members WHERE project_id=_project AND user_id=_user AND accepted_at IS NOT NULL AND role='admin'); $$;
REVOKE ALL ON FUNCTION public.is_project_attendance_admin(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.is_project_attendance_admin(uuid,uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.validate_attendance_reason() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NOT public.is_project_attendance_admin(auth.uid(),NEW.project_id) THEN RAISE EXCEPTION 'Endast projektadministratörer får rätta eller komplettera stämplingar'; END IF; IF NEW.reason IS NULL OR length(btrim(NEW.reason)) = 0 THEN RAISE EXCEPTION 'Ange en anledning för rättelsen'; END IF; NEW.edited_by := auth.uid(); NEW.created_at := clock_timestamp(); RETURN NEW; END; $$;
CREATE OR REPLACE FUNCTION public.validate_attendance_review() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NOT public.is_project_attendance_admin(auth.uid(),NEW.project_id) THEN RAISE EXCEPTION 'Endast projektadministratörer får granska pass'; END IF; IF NEW.reason IS NULL OR length(btrim(NEW.reason))=0 THEN RAISE EXCEPTION 'Ange en anledning'; END IF; NEW.reviewed_by := auth.uid(); NEW.created_at := clock_timestamp(); RETURN NEW; END; $$;
CREATE TRIGGER validate_attendance_review BEFORE INSERT ON public.attendance_reviews FOR EACH ROW EXECUTE FUNCTION public.validate_attendance_review();
CREATE UNIQUE INDEX attendance_review_once ON public.attendance_reviews(project_id,fingerprint);
CREATE OR REPLACE FUNCTION public.lock_attendance_project() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$ BEGIN PERFORM 1 FROM public.projects WHERE id=NEW.project_id FOR UPDATE; RETURN NEW; END; $$;
CREATE TRIGGER lock_attendance_project BEFORE INSERT OR UPDATE ON public.check_ins FOR EACH ROW EXECUTE FUNCTION public.lock_attendance_project();
CREATE OR REPLACE FUNCTION public.confirm_attendance_review(_project_id uuid,_fingerprint text,_reason text,_expected_events jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_events jsonb; v_kind text;
BEGIN
 IF NOT public.is_project_attendance_admin(auth.uid(),_project_id) THEN RAISE EXCEPTION 'Endast projektadministratörer får granska pass'; END IF;
 PERFORM 1 FROM public.projects WHERE id=_project_id FOR UPDATE;
 SELECT COALESCE(jsonb_agg(jsonb_build_array(id,employee_id,type,ts) ORDER BY ts,id),'[]'::jsonb) INTO v_events FROM public.check_ins WHERE project_id=_project_id;
 IF v_events IS DISTINCT FROM _expected_events THEN RAISE EXCEPTION 'Stämplingarna har ändrats. Ladda om och granska igen.'; END IF;
 v_kind := (_fingerprint::jsonb)->>0;
 IF v_kind NOT IN ('duplicate_in','duplicate_out','long_shift') THEN RAISE EXCEPTION 'Saknade stämplingar måste kompletteras'; END IF;
 INSERT INTO public.attendance_reviews(project_id,fingerprint,reason,reviewed_by) VALUES (_project_id,_fingerprint,btrim(_reason),auth.uid());
END; $$;
REVOKE ALL ON FUNCTION public.confirm_attendance_review(uuid,text,text,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.confirm_attendance_review(uuid,text,text,jsonb) TO authenticated,service_role;
REVOKE INSERT ON public.attendance_reviews FROM authenticated;
