-- Promote a signed-up user to admin.
-- Run in Supabase → SQL Editor (or: node scripts/run-sql-file.mjs scripts/promote-admin.sql
-- after editing the email below).
--
-- App auth checks profiles.role (not JWT metadata).

UPDATE profiles
SET
  role = 'admin',
  updated_at = NOW()
WHERE email = 'REPLACE_WITH_ADMIN_EMAIL@example.com';

-- Optional: keep auth metadata in sync (not required for this app today)
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'REPLACE_WITH_ADMIN_EMAIL@example.com';

-- Verify
SELECT id, email, role
FROM profiles
WHERE email = 'REPLACE_WITH_ADMIN_EMAIL@example.com';
