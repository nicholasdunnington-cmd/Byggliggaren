ALTER TABLE public.projects DROP CONSTRAINT projects_owner_id_fkey;
ALTER TABLE public.projects ADD CONSTRAINT projects_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT projects_owner_id_fkey ON public.projects IS 'RESTRICT: removing a login account must never delete projects or their attendance history.';