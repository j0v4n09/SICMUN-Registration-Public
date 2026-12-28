-- Committee audience MS/HS + working language.
-- Enum ADD VALUE must not run in the same transaction as INSERTs that use it.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'conference' AND e.enumlabel = 'ms_hs'
  ) THEN
    ALTER TYPE conference ADD VALUE 'ms_hs';
  END IF;
END $$;

ALTER TABLE committees
  ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'en';

UPDATE committees
SET language = 'en'
WHERE language IS NULL OR language = '';
