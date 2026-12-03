ALTER TABLE public.outreach_optouts ADD COLUMN IF NOT EXISTS reason text NOT NULL DEFAULT 'nej_tack';
ALTER TABLE public.outreach_optouts DROP CONSTRAINT IF EXISTS outreach_optouts_reason_check;
ALTER TABLE public.outreach_optouts ADD CONSTRAINT outreach_optouts_reason_check CHECK (reason IN ('nej_tack', 'studs'));
ALTER TABLE public.outreach_inbox_state ADD COLUMN IF NOT EXISTS bounce_scan_done boolean NOT NULL DEFAULT false;