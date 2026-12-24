ALTER TABLE public.ek_jobs ADD COLUMN other_price integer CHECK (other_price IS NULL OR (price_model = 'fast' AND other_price >= 0 AND other_price <= 100000000)), ADD COLUMN other_label text CHECK (other_label IS NULL OR char_length(other_label) <= 80), ADD CONSTRAINT ek_jobs_price_parts CHECK (fixed_price IS NULL OR fixed_price >= coalesce(material_price,0) + coalesce(other_price,0));
ALTER TABLE public.ek_changes ADD COLUMN other_price integer CHECK (other_price IS NULL OR (price_model = 'fast' AND other_price >= 0 AND other_price <= 100000000)), ADD COLUMN other_label text CHECK (other_label IS NULL OR char_length(other_label) <= 80), ADD CONSTRAINT ek_changes_price_parts CHECK (fixed_price IS NULL OR fixed_price >= coalesce(material_price,0) + coalesce(other_price,0));
DO $$ DECLARE fn regprocedure; source text; revised text; BEGIN
 FOREACH fn IN ARRAY ARRAY['public.ek_public_view(text)'::regprocedure, 'public.ek_public_approve(text,boolean)'::regprocedure] LOOP
 source := pg_get_functiondef(fn);
 revised := replace(replace(source, '''material_price'',j.material_price', '''other_price'',j.other_price,''other_label'',j.other_label,''material_price'',j.material_price'), '''material_price'',c.material_price', '''other_price'',c.other_price,''other_label'',c.other_label,''material_price'',c.material_price');
 IF revised = source THEN RAISE EXCEPTION 'Expected price fields missing in %', fn; END IF;
 EXECUTE revised;
 END LOOP;
END $$;