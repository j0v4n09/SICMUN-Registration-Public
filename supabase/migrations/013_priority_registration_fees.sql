-- Priority registration fees (through October 11, 2026).
-- Independent $120 · School delegate $75 · School fee $30 and faculty $25 stay in app code.

UPDATE registration_settings
SET
  independent_delegate_fee_cents = 12000,
  delegation_delegate_fee_cents = 7500,
  updated_at = NOW();

ALTER TABLE registration_settings
  ALTER COLUMN independent_delegate_fee_cents SET DEFAULT 12000;

ALTER TABLE registration_settings
  ALTER COLUMN delegation_delegate_fee_cents SET DEFAULT 7500;
