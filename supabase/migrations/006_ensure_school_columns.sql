-- Safe to re-run. Ensures schools/delegates columns and enum values the app expects.
-- Paste into Supabase SQL Editor if sponsor dashboard queries fail with "Failed query".

ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS registration_details JSONB;

ALTER TABLE delegates
  ADD COLUMN IF NOT EXISTS extra_details JSONB;

-- registration_type must include school-pay (used by sponsor roster flow)
ALTER TYPE registration_type ADD VALUE IF NOT EXISTS 'delegation_school_pay';
