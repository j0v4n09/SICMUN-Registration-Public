-- Country/delegation seats inside a committee, plus the delegate -> country link.
-- Safe to re-run.

CREATE TABLE IF NOT EXISTS committee_countries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  committee_id uuid NOT NULL REFERENCES committees (id) ON DELETE CASCADE,
  name text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS committee_countries_committee_name_unique
  ON committee_countries (committee_id, name);

CREATE INDEX IF NOT EXISTS committee_countries_committee_id_idx
  ON committee_countries (committee_id);

ALTER TABLE committee_assignments
  ADD COLUMN IF NOT EXISTS country_id uuid
  REFERENCES committee_countries (id) ON DELETE SET NULL;

-- Repeated NULLs are allowed, so unassigned delegates are unconstrained while
-- a claimed country cannot be handed to two delegates.
CREATE UNIQUE INDEX IF NOT EXISTS committee_assignments_country_unique
  ON committee_assignments (country_id);

ALTER TABLE committee_countries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone authenticated can view committee countries"
  ON committee_countries;
CREATE POLICY "Anyone authenticated can view committee countries"
  ON committee_countries FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "Admins full access to committee countries"
  ON committee_countries;
CREATE POLICY "Admins full access to committee countries"
  ON committee_countries FOR ALL USING (public.get_user_role() = 'admin');

-- Test data: give every existing committee a small starter country list so the
-- feature is usable before the real roster arrives.
INSERT INTO committee_countries (committee_id, name, sort_order)
SELECT c.id, seed.name, seed.sort_order
FROM committees c
CROSS JOIN (
  VALUES
    ('United States', 1),
    ('United Kingdom', 2),
    ('France', 3),
    ('China', 4),
    ('Russian Federation', 5),
    ('Brazil', 6),
    ('India', 7),
    ('Kenya', 8),
    ('Japan', 9),
    ('Germany', 10)
) AS seed (name, sort_order)
ON CONFLICT (committee_id, name) DO NOTHING;
