-- Flowchart registration fields (run once if you already used COMPLETE_SETUP.sql)
ALTER TABLE schools
  ADD COLUMN IF NOT EXISTS registration_details JSONB;

ALTER TABLE delegates
  ADD COLUMN IF NOT EXISTS extra_details JSONB;
