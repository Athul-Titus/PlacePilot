-- PlacePilot: Private Storage Buckets & Policies

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  (
    'resumes',
    'resumes',
    false,
    10485760, -- 10 MB
    ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
  ),
  (
    'attachments',
    'attachments',
    false,
    15728640, -- 15 MB
    ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
      'image/webp'
    ]
  ),
  (
    'resources',
    'resources',
    false,
    20971520, -- 20 MB
    ARRAY[
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/png',
      'image/jpeg',
      'image/webp',
      'text/plain'
    ]
  )
ON CONFLICT (id) DO NOTHING;

-- Storage RLS: users may only access objects under {auth.uid()}/ in private buckets
CREATE POLICY placepilot_storage_select ON storage.objects
  FOR SELECT
  USING (
    bucket_id IN ('resumes', 'attachments', 'resources')
    AND public.is_authorised_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY placepilot_storage_insert ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id IN ('resumes', 'attachments', 'resources')
    AND public.is_authorised_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY placepilot_storage_update ON storage.objects
  FOR UPDATE
  USING (
    bucket_id IN ('resumes', 'attachments', 'resources')
    AND public.is_authorised_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY placepilot_storage_delete ON storage.objects
  FOR DELETE
  USING (
    bucket_id IN ('resumes', 'attachments', 'resources')
    AND public.is_authorised_user()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
