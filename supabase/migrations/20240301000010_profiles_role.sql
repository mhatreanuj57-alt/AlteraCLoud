-- 0010_profiles_role.sql
-- Server-side role determination + fix malformed CSMU admin email

-- Fix the malformed admin email in admin_users (was missing the '@')
UPDATE admin_users
SET email = 'mhatre.anuj0855@csmu.ac.in'
WHERE email = 'mhatre.anuj0855.csmu.ac.in';

-- Profiles table: server-side source of truth for user roles.
-- The client fetches role via the get-role edge function instead of
-- comparing emails against a hardcoded client-side list.
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Only the service role (edge functions) may read/write profiles.
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Service role full access to profiles" ON profiles
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Seed the 4 admin emails with role='admin'
INSERT INTO profiles (email, role) VALUES
  ('anujmhatre125@gmail.com', 'admin'),
  ('nehapatil0045@gmail.com', 'admin'),
  ('anujmhatre345@gmail.com', 'admin'),
  ('mhatre.anuj0855@csmu.ac.in', 'admin')
ON CONFLICT (email) DO UPDATE SET role = 'admin';

-- Keep profiles in sync with the admin_users whitelist going forward
INSERT INTO profiles (email, role)
SELECT email, 'admin' FROM admin_users
ON CONFLICT (email) DO UPDATE SET role = 'admin';