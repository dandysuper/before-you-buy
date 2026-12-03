/*
# Public bucket for site images

1. Storage
- New bucket `site-assets` holding the app's own static images (the home page illustration).
- Public: images are served by URL to anyone, which is intended for site artwork.
- Limited to image types and 2 MB per file.
2. Security
- No storage policies are added, so visitors cannot upload, change or delete files.
  Only the server (service role) can write to this bucket.
*/

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('site-assets', 'site-assets', true, 2097152, ARRAY['image/webp', 'image/png', 'image/jpeg', 'image/svg+xml'])
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;
