CREATE POLICY "Admins upload bookkeeping attachments" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'bookkeeping-attachments' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins read bookkeeping attachments" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'bookkeeping-attachments' AND public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "Admins delete bookkeeping attachments" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'bookkeeping-attachments' AND public.has_role(auth.uid(), 'admin'::app_role));