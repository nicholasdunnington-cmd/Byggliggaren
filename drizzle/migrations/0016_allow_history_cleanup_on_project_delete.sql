CREATE OR REPLACE FUNCTION public.protect_attendance_history() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP = 'DELETE' AND NOT EXISTS (SELECT 1 FROM public.projects WHERE id = OLD.project_id) THEN RETURN OLD; END IF;
 RAISE EXCEPTION 'Rättelsehistorik får inte ändras eller raderas';
END; $$;
ALTER TABLE public.attendance_reviews DROP CONSTRAINT attendance_reviews_project_id_fkey;
ALTER TABLE public.attendance_reviews ADD CONSTRAINT attendance_reviews_project_id_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE;
CREATE OR REPLACE FUNCTION public.cleanup_deleted_project_audits() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN DELETE FROM public.check_in_audits WHERE project_id = OLD.id; RETURN OLD; END; $$;
REVOKE ALL ON FUNCTION public.cleanup_deleted_project_audits() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER cleanup_deleted_project_audits AFTER DELETE ON public.projects FOR EACH ROW EXECUTE FUNCTION public.cleanup_deleted_project_audits();