-- Sequential invoice numbers for payments (SICMUN-00001, …).

CREATE SEQUENCE IF NOT EXISTS payment_invoice_number_seq;

ALTER TABLE payments
  ADD COLUMN IF NOT EXISTS invoice_number integer;

-- Backfill existing rows in creation order so numbering is stable.
WITH ordered AS (
  SELECT
    id,
    nextval('payment_invoice_number_seq') AS n
  FROM payments
  WHERE invoice_number IS NULL
  ORDER BY created_at ASC, id ASC
)
UPDATE payments p
SET invoice_number = ordered.n
FROM ordered
WHERE p.id = ordered.id;

-- Any leftover NULLs (edge race) get a number
UPDATE payments
SET invoice_number = nextval('payment_invoice_number_seq')
WHERE invoice_number IS NULL;

ALTER TABLE payments
  ALTER COLUMN invoice_number SET NOT NULL,
  ALTER COLUMN invoice_number SET DEFAULT nextval('payment_invoice_number_seq');

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'payments_invoice_number_unique'
  ) THEN
    ALTER TABLE payments
      ADD CONSTRAINT payments_invoice_number_unique UNIQUE (invoice_number);
  END IF;
END $$;

DO $$
DECLARE
  max_n integer;
BEGIN
  SELECT COALESCE(MAX(invoice_number), 0) INTO max_n FROM payments;
  IF max_n < 1 THEN
    PERFORM setval('payment_invoice_number_seq', 1, false);
  ELSE
    PERFORM setval('payment_invoice_number_seq', max_n, true);
  END IF;
END $$;
