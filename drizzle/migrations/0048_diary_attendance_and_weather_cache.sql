ALTER TABLE public.project_diary_entries ADD COLUMN attendance_people jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE TABLE public.project_diary_weather (project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE, entry_date date NOT NULL, weather text NOT NULL, fetched_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(project_id,entry_date));
GRANT ALL ON public.project_diary_weather TO service_role;
ALTER TABLE public.project_diary_weather ENABLE ROW LEVEL SECURITY;