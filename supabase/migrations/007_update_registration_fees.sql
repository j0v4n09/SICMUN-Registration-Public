-- Safe to re-run. Flat 2026-27 fee schedule (same for SICMUN Jr. and SICMUN HS).
--   Independent delegate: $125.00
--   Delegate with a school: $79.00
-- School fee ($35.00) and faculty fee ($25.00) are applied in app code at checkout.

UPDATE registration_settings
SET
  independent_delegate_fee_cents = 12500,
  delegation_delegate_fee_cents = 7900,
  early_bird_discount_cents = 0,
  updated_at = NOW();

ALTER TABLE registration_settings
  ALTER COLUMN independent_delegate_fee_cents SET DEFAULT 12500;

ALTER TABLE registration_settings
  ALTER COLUMN delegation_delegate_fee_cents SET DEFAULT 7900;
