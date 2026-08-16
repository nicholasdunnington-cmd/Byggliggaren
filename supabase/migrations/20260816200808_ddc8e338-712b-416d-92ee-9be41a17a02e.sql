ALTER TABLE public.projects
ADD COLUMN IF NOT EXISTS capture_location boolean NOT NULL DEFAULT false,
ADD COLUMN IF NOT EXISTS location_radius_meters integer NOT NULL DEFAULT 200,
ADD COLUMN IF NOT EXISTS address_lat double precision,
ADD COLUMN IF NOT EXISTS address_lng double precision;

ALTER TABLE public.check_ins
ADD COLUMN IF NOT EXISTS lat double precision,
ADD COLUMN IF NOT EXISTS lng double precision,
ADD COLUMN IF NOT EXISTS location_accuracy double precision;