ALTER TABLE public.profiles
  ADD COLUMN contact_email text NOT NULL DEFAULT '' CHECK (char_length(contact_email) <= 254),
  ADD COLUMN contact_phone text NOT NULL DEFAULT '' CHECK (char_length(contact_phone) <= 30);