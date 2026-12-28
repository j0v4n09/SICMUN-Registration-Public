-- Add college conference option. Safe to re-run.
-- NOTE: enum ADD VALUE must commit before the new label can be used in INSERT.
-- Run these as separate statements (not one transaction).

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'conference' AND e.enumlabel = 'college'
  ) THEN
    ALTER TYPE conference ADD VALUE 'college';
  END IF;
END $$;

-- Commit happens between statements when run via psql / migration runners.
-- If running manually in one session, execute the block above, then this INSERT.

INSERT INTO registration_settings (
  conference,
  conference_name,
  registration_open,
  independent_delegate_fee_cents,
  delegation_delegate_fee_cents
)
SELECT 'college', 'SICMUN IX (College)', FALSE, 12500, 7900
WHERE NOT EXISTS (
  SELECT 1 FROM registration_settings WHERE conference = 'college'
);
