
CREATE POLICY "skv-exports service role only select"
ON storage.objects FOR SELECT
TO service_role
USING (bucket_id = 'skv-exports');

CREATE POLICY "skv-exports service role only insert"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'skv-exports');

CREATE POLICY "skv-exports service role only update"
ON storage.objects FOR UPDATE
TO service_role
USING (bucket_id = 'skv-exports');

CREATE POLICY "skv-exports service role only delete"
ON storage.objects FOR DELETE
TO service_role
USING (bucket_id = 'skv-exports');
