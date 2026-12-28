-- Per-admin opt-in for registration notification emails.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS notify_on_registrations boolean NOT NULL DEFAULT false;
