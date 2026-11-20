-- Restauranger med SCB-startdatum äldre än 90 dagar är ombildningar, inte nystartade.
update public.scb_establishments
set status = 'ej_intressant'
where is_baseline = false and status = 'ny' and start_date < current_date - 90;
