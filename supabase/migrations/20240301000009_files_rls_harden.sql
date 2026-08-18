-- 0009_files_rls_harden.sql
-- Fix: anonymous readers can no longer see uploader PII (uploaded_by) or
-- internal storage paths (storage_path) on the files table.
--
-- Strategy (per Strix remediation):
--   1. Drop the broad anonymous SELECT policy that exposed ALL columns.
--   2. Keep a scoped anonymous read of DEPLOYED files only, so the public
--      file grid keeps working (is_deployed = true rows are the public set).
--   3. Column-level grants: anon can only select public metadata columns.
--      uploaded_by and storage_path are NOT selectable anonymously anymore.
--   4. Supabase-Auth users retain full read access to all rows/columns.

ALTER TABLE files ENABLE ROW LEVEL SECURITY;

-- Drop the broad anonymous-read policy (leaked uploaded_by / storage_path)
DROP POLICY IF EXISTS "Anyone can read deployed files" ON files;

-- Scoped anonymous read: only deployed files (public grid still works)
DROP POLICY IF EXISTS "Public can read deployed files" ON files;
CREATE POLICY "Public can read deployed files" ON files
  FOR SELECT
  TO anon
  USING (is_deployed = true);

-- Column-level security: anon cannot select PII / internal columns
REVOKE SELECT ON files FROM anon;
GRANT SELECT (
  id,
  name,
  original_name,
  section,
  file_type,
  mime_type,
  size_bytes,
  is_deployed,
  course,
  downloads,
  views,
  created_at,
  updated_at
) ON files TO anon;

-- Authenticated users (Supabase Auth) keep full read of all rows/columns
DROP POLICY IF EXISTS "Authenticated users can read all files" ON files;
CREATE POLICY "Authenticated users can read all files" ON files
  FOR SELECT
  TO authenticated
  USING (true);

-- Admin INSERT/UPDATE/DELETE policy is unchanged (already locked down)