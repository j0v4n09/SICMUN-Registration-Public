-- School-level committee/country packages.
-- Admin allocates (committee + country) seats to a school; the sponsor maps
-- roster delegates onto those seats and submits into committee_assignments.
-- Safe to re-run.

CREATE TABLE IF NOT EXISTS school_assignment_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id uuid NOT NULL REFERENCES schools (id) ON DELETE CASCADE,
  committee_id uuid NOT NULL REFERENCES committees (id) ON DELETE CASCADE,
  country_id uuid NOT NULL REFERENCES committee_countries (id) ON DELETE CASCADE,
  assigned_delegate_id uuid REFERENCES delegates (id) ON DELETE SET NULL,
  submitted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- A country seat can only be given to one school (and later one delegate).
CREATE UNIQUE INDEX IF NOT EXISTS school_assignment_slots_country_unique
  ON school_assignment_slots (country_id);

CREATE UNIQUE INDEX IF NOT EXISTS school_assignment_slots_delegate_unique
  ON school_assignment_slots (assigned_delegate_id)
  WHERE assigned_delegate_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS school_assignment_slots_school_id_idx
  ON school_assignment_slots (school_id);

ALTER TABLE school_assignment_slots ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins full access to school assignment slots"
  ON school_assignment_slots;
CREATE POLICY "Admins full access to school assignment slots"
  ON school_assignment_slots FOR ALL USING (public.get_user_role() = 'admin');

DROP POLICY IF EXISTS "Sponsors manage own school assignment slots"
  ON school_assignment_slots;
CREATE POLICY "Sponsors manage own school assignment slots"
  ON school_assignment_slots FOR ALL USING (
    EXISTS (
      SELECT 1 FROM schools s
      WHERE s.id = school_assignment_slots.school_id
        AND s.sponsor_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Sponsors can view own school assignment slots"
  ON school_assignment_slots;
CREATE POLICY "Sponsors can view own school assignment slots"
  ON school_assignment_slots FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM schools s
      WHERE s.id = school_assignment_slots.school_id
        AND s.sponsor_id = auth.uid()
    )
  );

GRANT SELECT, INSERT, UPDATE, DELETE ON school_assignment_slots
  TO authenticated, service_role;
