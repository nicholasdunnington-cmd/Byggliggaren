ALTER TABLE public.projects
  ADD COLUMN checkin_method text NOT NULL DEFAULT 'both' CHECK (checkin_method IN ('both', 'kiosk', 'mobile')),
  ADD COLUMN kiosk_key text NOT NULL DEFAULT encode(extensions.gen_random_bytes(16), 'hex');

COMMENT ON COLUMN public.projects.checkin_method IS 'Restaurangboken: both = surfplatta och egen mobil, kiosk = enbart gemensam surfplatta, mobile = enbart egen mobil.';
COMMENT ON COLUMN public.projects.kiosk_key IS 'Hemlig nyckel i stämpelklockans länk; kopplar surfplattan till verksamheten.';