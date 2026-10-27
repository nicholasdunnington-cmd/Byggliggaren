CREATE TABLE public.attendance_reviews (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 project_id uuid NOT NULL REFERENCES public.projects(id),
 fingerprint text NOT NULL,
 reason text NOT NULL,
 reviewed_by uuid NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
GRANT SELECT, INSERT ON public.attendance_reviews TO authenticated;
GRANT ALL ON public.attendance_reviews TO service_role;
ALTER TABLE public.attendance_reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Project viewers read reviews" ON public.attendance_reviews FOR SELECT TO authenticated USING (public.is_project_viewer(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Managers review anomalies" ON public.attendance_reviews FOR INSERT TO authenticated WITH CHECK (reviewed_by = auth.uid() AND length(btrim(reason)) > 0 AND length(fingerprint) BETWEEN 1 AND 4000 AND (public.is_project_member(auth.uid(), project_id) OR public.has_role(auth.uid(), 'admin'::public.app_role)));
CREATE INDEX attendance_reviews_project ON public.attendance_reviews(project_id, created_at, id);
GRANT SELECT ON public.check_in_audits TO authenticated;
CREATE POLICY "Viewers read correction history" ON public.check_in_audits FOR SELECT TO authenticated USING (public.is_project_viewer(auth.uid(), project_id));
CREATE OR REPLACE FUNCTION public.protect_attendance_history() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN RAISE EXCEPTION 'Rättelsehistorik får inte ändras eller raderas'; END; $$;
CREATE TRIGGER protect_check_in_audits BEFORE UPDATE OR DELETE ON public.check_in_audits FOR EACH ROW EXECUTE FUNCTION public.protect_attendance_history();
CREATE TRIGGER protect_attendance_reviews BEFORE UPDATE OR DELETE ON public.attendance_reviews FOR EACH ROW EXECUTE FUNCTION public.protect_attendance_history();
CREATE OR REPLACE FUNCTION public.validate_attendance_reason() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$ BEGIN IF NEW.reason IS NULL OR length(btrim(NEW.reason)) = 0 THEN RAISE EXCEPTION 'Ange en anledning för rättelsen'; END IF; RETURN NEW; END; $$;
CREATE TRIGGER validate_check_in_audit_reason BEFORE INSERT ON public.check_in_audits FOR EACH ROW EXECUTE FUNCTION public.validate_attendance_reason();
CREATE OR REPLACE FUNCTION public.edit_check_in(_check_in_id uuid, _new_ts timestamptz, _new_type text, _reason text) RETURNS public.check_ins LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_old public.check_ins; v_row public.check_ins;
BEGIN
 IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 IF _new_ts IS NULL OR _new_type IS NULL OR _new_type NOT IN ('in','out') THEN RAISE EXCEPTION 'Ogiltig stämpling'; END IF;
 IF _reason IS NULL OR length(btrim(_reason)) = 0 THEN RAISE EXCEPTION 'Ange en anledning för rättelsen'; END IF;
 SELECT * INTO v_old FROM public.check_ins WHERE id = _check_in_id FOR UPDATE;
 IF v_old.id IS NULL THEN RAISE EXCEPTION 'Stämplingen saknas'; END IF;
 IF NOT public.is_project_member(v_user, v_old.project_id) AND NOT public.has_role(v_user, 'admin'::public.app_role) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 IF v_old.ts = _new_ts AND v_old.type = _new_type THEN RETURN v_old; END IF;
 UPDATE public.check_ins SET ts = _new_ts, type = _new_type WHERE id = _check_in_id RETURNING * INTO v_row;
 INSERT INTO public.check_in_audits(check_in_id,project_id,edited_by,old_ts,new_ts,old_type,new_type,reason,action) VALUES (_check_in_id,v_old.project_id,v_user,v_old.ts,_new_ts,v_old.type,_new_type,btrim(_reason),'edit');
 RETURN v_row;
END; $$;
CREATE OR REPLACE FUNCTION public.edit_check_in_checked(_check_in_id uuid, _expected_ts timestamptz, _expected_type text, _expected_audit_id uuid, _new_ts timestamptz, _new_type text, _reason text) RETURNS public.check_ins LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_old public.check_ins; v_audit uuid; v_row public.check_ins;
BEGIN
 IF auth.uid() IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
 SELECT * INTO v_old FROM public.check_ins WHERE id = _check_in_id FOR UPDATE;
 IF v_old.id IS NULL OR (NOT public.is_project_member(auth.uid(),v_old.project_id) AND NOT public.has_role(auth.uid(),'admin'::public.app_role)) THEN RAISE EXCEPTION 'Not authorized'; END IF;
 SELECT id INTO v_audit FROM public.check_in_audits WHERE check_in_id = _check_in_id ORDER BY created_at DESC,id DESC LIMIT 1;
 IF v_old.ts IS DISTINCT FROM _expected_ts OR v_old.type IS DISTINCT FROM _expected_type OR v_audit IS DISTINCT FROM _expected_audit_id THEN RAISE EXCEPTION 'Stämplingen har ändrats av någon annan. Ladda om och granska igen.'; END IF;
 SELECT * INTO v_row FROM public.edit_check_in(_check_in_id,_new_ts,_new_type,_reason);
 RETURN v_row;
END; $$;
REVOKE ALL ON FUNCTION public.edit_check_in_checked(uuid,timestamptz,text,uuid,timestamptz,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.edit_check_in_checked(uuid,timestamptz,text,uuid,timestamptz,text,text) TO authenticated,service_role;
