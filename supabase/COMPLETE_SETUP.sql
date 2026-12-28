-- ============================================================================
-- SICMUN Registration — COMPLETE DATABASE SETUP (Phases 1–3)
-- ============================================================================
-- Fresh project? Paste this ENTIRE file into the Supabase SQL Editor and Run once.
-- Do NOT also run the numbered migration files if you use this file.
--
-- Includes:
--   • Enums + all tables
--   • SICMUN Jr. / SICMUN HS (conference column)
--   • Auth profile trigger
--   • Row Level Security policies
--   • Registration settings for both conferences
--   • Seed committees for Jr. and HS
-- ============================================================================

-- ─── Enums ───────────────────────────────────────────────────────────────────

CREATE TYPE user_role AS ENUM ('admin', 'sponsor', 'delegate');
CREATE TYPE registration_type AS ENUM (
  'independent',
  'delegation_individual_pay',
  'delegation_school_pay'
);
CREATE TYPE registration_status AS ENUM (
  'draft',
  'pending_payment',
  'active',
  'cancelled'
);
CREATE TYPE payment_status AS ENUM (
  'pending',
  'paid',
  'refunded',
  'cancelled',
  'failed'
);
CREATE TYPE experience_level AS ENUM ('beginner', 'intermediate', 'advanced');
CREATE TYPE invite_token_status AS ENUM ('active', 'used', 'expired', 'revoked');
CREATE TYPE conference AS ENUM ('junior', 'high_school');

-- ─── Profiles ────────────────────────────────────────────────────────────────

CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  preferred_name TEXT,
  phone TEXT,
  role user_role NOT NULL DEFAULT 'delegate',
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, first_name, last_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    NEW.raw_user_meta_data ->> 'first_name',
    NEW.raw_user_meta_data ->> 'last_name',
    COALESCE(
      (NEW.raw_app_meta_data ->> 'role')::user_role,
      'delegate'::user_role
    )
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Schools ─────────────────────────────────────────────────────────────────

CREATE TABLE schools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  zip_code TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  conference conference NOT NULL DEFAULT 'high_school',
  registration_type registration_type NOT NULL DEFAULT 'delegation_individual_pay',
  sponsor_id UUID REFERENCES profiles(id),
  max_delegates INTEGER,
  registration_details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX schools_conference_idx ON schools(conference);
CREATE UNIQUE INDEX schools_sponsor_conference_unique
  ON schools(sponsor_id, conference)
  WHERE sponsor_id IS NOT NULL;

-- ─── Sponsors ────────────────────────────────────────────────────────────────

CREATE TABLE sponsors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ─── Delegates ───────────────────────────────────────────────────────────────

CREATE TABLE delegates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  conference conference NOT NULL DEFAULT 'high_school',
  registration_type registration_type NOT NULL,
  registration_status registration_status NOT NULL DEFAULT 'draft',
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  preferred_name TEXT,
  email TEXT NOT NULL,
  phone TEXT,
  school_name TEXT,
  country TEXT,
  grade TEXT,
  dietary_restrictions TEXT,
  accessibility_needs TEXT,
  emergency_contact_name TEXT,
  emergency_contact_phone TEXT,
  guardian_name TEXT,
  guardian_phone TEXT,
  guardian_email TEXT,
  experience_level experience_level,
  policies_accepted_at TIMESTAMPTZ,
  checked_in_at TIMESTAMPTZ,
  extra_details JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX delegates_profile_id_unique ON delegates(profile_id);
CREATE INDEX delegates_school_id_idx ON delegates(school_id);
CREATE INDEX delegates_email_idx ON delegates(email);
CREATE INDEX delegates_conference_idx ON delegates(conference);

-- ─── Committees ──────────────────────────────────────────────────────────────

CREATE TABLE committees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  topic TEXT,
  conference conference NOT NULL DEFAULT 'high_school',
  difficulty TEXT NOT NULL DEFAULT 'intermediate',
  capacity INTEGER NOT NULL DEFAULT 30,
  chair_name TEXT,
  is_open BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX committees_conference_idx ON committees(conference);

-- ─── Committee Preferences ───────────────────────────────────────────────────

CREATE TABLE committee_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delegate_id UUID NOT NULL REFERENCES delegates(id) ON DELETE CASCADE,
  committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
  rank INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (delegate_id, committee_id),
  UNIQUE (delegate_id, rank)
);

-- ─── Committee Countries ─────────────────────────────────────────────────────

CREATE TABLE committee_countries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (committee_id, name)
);

CREATE INDEX committee_countries_committee_id_idx
  ON committee_countries (committee_id);

-- ─── Committee Assignments ───────────────────────────────────────────────────

CREATE TABLE committee_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delegate_id UUID NOT NULL REFERENCES delegates(id) ON DELETE CASCADE,
  committee_id UUID NOT NULL REFERENCES committees(id) ON DELETE CASCADE,
  country_id UUID REFERENCES committee_countries(id) ON DELETE SET NULL,
  assigned_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  is_manual_override BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (delegate_id)
);

-- Repeated NULLs are allowed, so only claimed countries are constrained.
CREATE UNIQUE INDEX committee_assignments_country_unique
  ON committee_assignments (country_id);

-- ─── Payments ────────────────────────────────────────────────────────────────

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  delegate_id UUID REFERENCES delegates(id) ON DELETE SET NULL,
  school_id UUID REFERENCES schools(id) ON DELETE SET NULL,
  stripe_checkout_session_id TEXT,
  stripe_payment_intent_id TEXT,
  amount_cents INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'usd',
  status payment_status NOT NULL DEFAULT 'pending',
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX payments_delegate_id_idx ON payments(delegate_id);
CREATE INDEX payments_school_id_idx ON payments(school_id);
CREATE UNIQUE INDEX payments_stripe_checkout_session_unique
  ON payments(stripe_checkout_session_id);

-- ─── Invite Tokens ───────────────────────────────────────────────────────────

CREATE TABLE invite_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id UUID NOT NULL REFERENCES schools(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  assigned_email TEXT,
  status invite_token_status NOT NULL DEFAULT 'active',
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  used_by_profile_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX invite_tokens_school_id_idx ON invite_tokens(school_id);

-- ─── Registration Settings ───────────────────────────────────────────────────

CREATE TABLE registration_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conference conference NOT NULL DEFAULT 'high_school',
  conference_name TEXT NOT NULL DEFAULT 'SICMUN IX (HS)',
  conference_date_start TIMESTAMPTZ,
  conference_date_end TIMESTAMPTZ,
  registration_open BOOLEAN NOT NULL DEFAULT FALSE,
  registration_close TIMESTAMPTZ,
  independent_delegate_fee_cents INTEGER NOT NULL DEFAULT 12500,
  delegation_delegate_fee_cents INTEGER NOT NULL DEFAULT 7900,
  early_bird_deadline TIMESTAMPTZ,
  early_bird_discount_cents INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX registration_settings_conference_unique
  ON registration_settings(conference);

INSERT INTO registration_settings (
  conference,
  conference_name,
  registration_open,
  independent_delegate_fee_cents,
  delegation_delegate_fee_cents
) VALUES
  ('high_school', 'SICMUN IX (HS)', FALSE, 12500, 7900),
  ('junior', 'SICMUN IX (MS)', FALSE, 12500, 7900);

-- ─── Audit Logs ──────────────────────────────────────────────────────────────

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX audit_logs_actor_id_idx ON audit_logs(actor_id);
CREATE INDEX audit_logs_entity_idx ON audit_logs(entity_type, entity_id);
CREATE INDEX audit_logs_created_at_idx ON audit_logs(created_at);

-- ─── Helpers ─────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION public.get_user_role()
RETURNS user_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER schools_updated_at BEFORE UPDATE ON schools
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER delegates_updated_at BEFORE UPDATE ON delegates
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER committees_updated_at BEFORE UPDATE ON committees
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER payments_updated_at BEFORE UPDATE ON payments
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER registration_settings_updated_at BEFORE UPDATE ON registration_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ─── Row Level Security ──────────────────────────────────────────────────────

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE sponsors ENABLE ROW LEVEL SECURITY;
ALTER TABLE delegates ENABLE ROW LEVEL SECURITY;
ALTER TABLE committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_countries ENABLE ROW LEVEL SECURITY;
ALTER TABLE committee_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE invite_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Admins can view all profiles"
  ON profiles FOR SELECT USING (public.get_user_role() = 'admin');
CREATE POLICY "Admins can update all profiles"
  ON profiles FOR UPDATE USING (public.get_user_role() = 'admin');

CREATE POLICY "Admins full access to schools"
  ON schools FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Sponsors can view own school"
  ON schools FOR SELECT
  USING (
    sponsor_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM sponsors s
      WHERE s.school_id = schools.id AND s.profile_id = auth.uid()
    )
  );
CREATE POLICY "Sponsors can update own school"
  ON schools FOR UPDATE
  USING (
    sponsor_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM sponsors s
      WHERE s.school_id = schools.id AND s.profile_id = auth.uid()
    )
  );
CREATE POLICY "Sponsors can insert schools"
  ON schools FOR INSERT
  WITH CHECK (
    public.get_user_role() IN ('sponsor', 'admin', 'delegate')
  );

CREATE POLICY "Admins full access to sponsors"
  ON sponsors FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Sponsors can view own record"
  ON sponsors FOR SELECT USING (profile_id = auth.uid());
CREATE POLICY "Users can insert own sponsor record"
  ON sponsors FOR INSERT WITH CHECK (profile_id = auth.uid());

CREATE POLICY "Admins full access to delegates"
  ON delegates FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Delegates can view own record"
  ON delegates FOR SELECT USING (profile_id = auth.uid());
CREATE POLICY "Delegates can update own record"
  ON delegates FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "Delegates can insert own record"
  ON delegates FOR INSERT WITH CHECK (profile_id = auth.uid());
CREATE POLICY "Sponsors can view school delegates"
  ON delegates FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sponsors s
      WHERE s.profile_id = auth.uid() AND s.school_id = delegates.school_id
    )
  );

CREATE POLICY "Anyone authenticated can view open committees"
  ON committees FOR SELECT
  USING (is_open = TRUE OR public.get_user_role() = 'admin');
CREATE POLICY "Admins full access to committees"
  ON committees FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Anyone authenticated can view committee countries"
  ON committee_countries FOR SELECT USING (TRUE);
CREATE POLICY "Admins full access to committee countries"
  ON committee_countries FOR ALL USING (public.get_user_role() = 'admin');

CREATE POLICY "Admins full access to preferences"
  ON committee_preferences FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Delegates manage own preferences"
  ON committee_preferences FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM delegates d
      WHERE d.id = committee_preferences.delegate_id AND d.profile_id = auth.uid()
    )
  );

CREATE POLICY "Admins full access to assignments"
  ON committee_assignments FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Delegates can view own assignment"
  ON committee_assignments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM delegates d
      WHERE d.id = committee_assignments.delegate_id AND d.profile_id = auth.uid()
    )
  );

CREATE POLICY "Admins full access to payments"
  ON payments FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Users can view own payments"
  ON payments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM delegates d
      WHERE d.id = payments.delegate_id AND d.profile_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM sponsors s
      WHERE s.profile_id = auth.uid() AND s.school_id = payments.school_id
    )
  );

CREATE POLICY "Admins full access to invite tokens"
  ON invite_tokens FOR ALL USING (public.get_user_role() = 'admin');
CREATE POLICY "Sponsors manage school invite tokens"
  ON invite_tokens FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM sponsors s
      WHERE s.profile_id = auth.uid() AND s.school_id = invite_tokens.school_id
    )
  );

CREATE POLICY "Anyone can read registration settings"
  ON registration_settings FOR SELECT USING (TRUE);
CREATE POLICY "Admins can update registration settings"
  ON registration_settings FOR UPDATE USING (public.get_user_role() = 'admin');

CREATE POLICY "Admins can view audit logs"
  ON audit_logs FOR SELECT USING (public.get_user_role() = 'admin');
CREATE POLICY "Admins can insert audit logs"
  ON audit_logs FOR INSERT WITH CHECK (public.get_user_role() = 'admin');

-- ─── Seed Committees ─────────────────────────────────────────────────────────

INSERT INTO committees (
  name, description, topic, conference, difficulty, capacity, is_open, sort_order
) VALUES
-- ─── High School (16) ───────────────────────────────────────────────────────
(
  'UNODC—Addressing the Global Synthetic Opioid Crisis (#3)',
  'The United Nations Office on Drugs and Crime works to combat international drug trafficking and organized crime. This committee will explore the international strategies regarding the growing crisis of illegal synthetics like opioids.',
  'Addressing the Global Synthetic Opioid Crisis',
  'high_school', 'beginner', 30, TRUE, 1
),
(
  'UNICEF—Addressing the Reintegration of Child Soldiers Post-Conflict (#16)',
  'The United Nations International Children''s Emergency Fund works to protect children affected by conflict. This committee will discuss approaches to helping former child soldiers be reintegrated into society successfully.',
  'Addressing the Reintegration of Child Soldiers Post-Conflict',
  'high_school', 'beginner', 30, TRUE, 2
),
(
  'UN Women—Ensuring Equitable Access to Maternal Healthcare for Women in Developing Nations (#5)',
  'The UN Women works to promote gender equality and protect the rights of women and girls across the world. This committee will focus upon the challenges women face in developing nations in relation to maternal health care, as well as develop strategies to improve access to prenatal care, safe childbirth, trained healthcare professionals, and important maternal health services.',
  'Ensuring Equitable Access to Maternal Healthcare for Women in Developing Nations',
  'high_school', 'beginner', 30, TRUE, 3
),
(
  'UN-Habitat—Addressing the Growth of Informal Settlements in Rapidly Urbanizing Cities (#11)',
  'The United Nations Human Settlements Programme works to promote sustainable urban development and adequate housing for all individuals worldwide. This committee will focus on finding solutions to the rapid growth of urban areas by providing access to affordable housing and essential services to those areas while ensuring that those vulnerable communities are not displaced.',
  'Addressing the Growth of Informal Settlements in Rapidly Urbanizing Cities',
  'high_school', 'beginner', 30, TRUE, 4
),
(
  'WHO—Regulating the Global Marketing and Sale of Counterfeit Weight-Loss Medications (#3)',
  'The World Health Organization works to address international public health challenges and improve access to safe healthcare. This committee will develop strategies to combat the issues caused by counterfeit weight-loss medications and to protect consumers from these dangerous and unsafe products.',
  'Regulating the Global Marketing and Sale of Counterfeit Weight-Loss Medications',
  'high_school', 'beginner', 30, TRUE, 5
),
(
  'UNEP—Strengthening Coastal Resilience Against Sea-Level Rise in Small Island Developing States (#13)',
  'The United Nations Environment Programme works to solve environmental issues facing the planet and to promote sustainable development. This committee will explore the challenges that small island nations face due to rising sea levels.',
  'Strengthening Coastal Resilience Against Sea-Level Rise in Small Island Developing States',
  'high_school', 'intermediate', 30, TRUE, 6
),
(
  'CCPCJ—Balancing Rehabilitation and Accountability in Juvenile Justice Systems Amid Rising Youth Crime (#16)',
  'The Commission on Crime Prevention and Criminal Justice promotes international cooperation on crime prevention and criminal justice. This committee will discuss juvenile justice systems and how they can balance accountability with rehabilitation, while noting rising youth crime.',
  'Balancing Rehabilitation and Accountability in Juvenile Justice Systems Amid Rising Youth Crime',
  'high_school', 'intermediate', 30, TRUE, 7
),
(
  'OHCHR—Ensuring Protections for Journalists in Conflict-Afflicted Regions (#16)',
  'The Office of the High Commissioner for Human Rights works to promote and protect human rights around the world. This committee will discuss the risks that journalists face in conflict ridden areas and develop strategies to protect these journalists from human rights violations and improve press freedom.',
  'Ensuring Protections for Journalists in Conflict-Afflicted Regions',
  'high_school', 'intermediate', 30, TRUE, 8
),
(
  'IMO—Securing International Shipping Routes Against Maritime Conflict and Piracy (#9) (#16)',
  'The International Maritime Organization works to promote the safety, security, and efficiency of international shipping. This committee will discuss the threats that piracy and maritime conflict cause to global shipping routes, and develop strategies to mitigate the impact of those threats and ensure the continued operation of international maritime trade routes.',
  'Securing International Shipping Routes Against Maritime Conflict and Piracy',
  'high_school', 'intermediate', 30, TRUE, 9
),
(
  'FAO—The “Energy Drink” Health Crisis in the 21st Century and Beyond (#16)',
  'The Food and Agriculture Organization of the United Nations works to improve food safety, nutrition, and food security worldwide. This committee will investigate the growing health concerns associated with energy drink consumption, especially among the youth, and debate to find solutions to properly ensure the safety of those who consume these drinks.',
  'The Energy Drink Health Crisis in the 21st Century and Beyond',
  'high_school', 'intermediate', 30, TRUE, 10
),
(
  'Press Corps',
  'The Press Corps will allow the delegates to report on the conference through articles, interviews, photography, and other creative methods. Delegates will interview delegates, report on committee progress, take photographs, and produce written blurbs that capture important debates and developments of their committee throughout the conference.',
  'Conference press coverage',
  'high_school', 'press_corps', 24, TRUE, 11
),
(
  'The United States Senate—The Case of Birthright Citizenship (#10) (#16)',
  'The United States Senate is the upper chamber of the U.S. Congress and plays an incredibly important role in shaping federal legislation and national policy. This committee will discuss the various different arguments for and against citizenship rights for individuals born within the United States, with senators advancing their legal arguments considering potential legislative reforms to existing citizenship law.',
  'The Case of Birthright Citizenship',
  'high_school', 'advanced', 30, TRUE, 12
),
(
  'General Assembly—Evaluating Security Council Reform and Equitable Global Power Distribution (#10) (#16)',
  'The United Nations General Assembly provides all UN Member States with a forum to discuss various international issues and coordinate responses. This committee will review whether the current structure of the UN Security Council is representative of the current international community, and what reforms, if any, should be made to improve its representation or power distribution amongst member nations.',
  'Evaluating Security Council Reform and Equitable Global Power Distribution',
  'high_school', 'advanced', 40, TRUE, 13
),
(
  'ICJ—Application of the Genocide Convention: Sudan v. UAE (#16)',
  'The International Court of Justice is the principal judicial tool of the United Nations and resolves legal disputes between states. This committee will examine the case of Sudan v. United Arab Emirates and the application of the Genocide Convention. Delegates will analyze legal arguments and evidence to determine the responsibilities of the states involved.',
  'Application of the Genocide Convention: Sudan v. UAE',
  'high_school', 'advanced', 20, TRUE, 14
),
(
  'Historical Crisis—The Cuban Missile Crisis: Preventing the Abuse of Nuclear Weapons for Political Domination',
  'This Historical Crisis committee places delegates at the center of the Cuban Missile Crisis, where decisions can rapidly reshape the course of history. Delegates will have to navigate the diplomatic tensions and competing national threats, making decisions in order to avoid a nuclear crisis.',
  'The Cuban Missile Crisis',
  'high_school', 'advanced', 24, TRUE, 15
),
(
  'Ad Hoc',
  'The Ad Hoc committee is unlike traditional committees. The topic, scenario, and delegate roles of the committee will remain secret until on the day of conference where each delegate will receive their role on their desk. Delegates will be challenged to quickly research new information, adapt to unexpected developments, and respond to an evolving crisis with limited preparation. This committee is recommended for experienced delegates.',
  'Secret topic released at conference',
  'high_school', 'ad_hoc', 20, TRUE, 16
),

-- ─── Middle School / SICMUN Jr. (11) ──────────────────────────────────────────
(
  'FAO—Strengthening Global Food Security Against Climate-Induced Crop Failures (#2)',
  'The Food and Agriculture Organization works to improve food security and agricultural development. This committee will explore how nations can protect their agriculture from the effects of droughts, extreme temperatures, and unpredictable weather while ensuring their food supplies remain accessible and abundant.',
  'Strengthening Global Food Security Against Climate-Induced Crop Failures',
  'junior', 'beginner', 28, TRUE, 1
),
(
  'UNDRR—Developing Equitable Early-Warning Systems for Disaster-Prone Developing Nations (#9) (#11)',
  'The United Nations Office for Disaster Risk Reduction works to reduce the risks and impacts of natural and human-made disasters around the world. This committee will examine how developing nations can increase access to effective early-warning systems while improving international cooperation, disaster preparedness, and resilient infrastructure.',
  'Developing Equitable Early-Warning Systems for Disaster-Prone Developing Nations',
  'junior', 'beginner', 28, TRUE, 2
),
(
  'UNEP—Combating Desertification and Land Degradation in Vulnerable Regions (#15)',
  'The United Nations Environment Programme works to protect the environment and promote sustainable development around the world. This committee will explore strategies to combat desertification and land degradation through land restoration and sustainable practices while protecting the vulnerable communities and ecosystems that depend on these lands.',
  'Combating Desertification and Land Degradation in Vulnerable Regions',
  'junior', 'beginner', 28, TRUE, 3
),
(
  'SOCHUM—Combating Inequitable Access to Basic Hygiene Products in Developing Countries (#3) (#6)',
  'The Social, Humanitarian & Cultural Committee works to address global issues related to human rights, humanitarian efforts, and social issues. This committee will investigate the various barriers to basic hygiene and sanitation in developing countries and develop strategies to improve the availability of basic sanitation resources and services.',
  'Combating Inequitable Access to Basic Hygiene Products in Developing Countries',
  'junior', 'beginner', 28, TRUE, 4
),
(
  'ILO—Protecting Workers from Extreme Heat and Climate-Related Workplace Hazards (#8) (#13)',
  'The International Labour Organization works to promote safe working conditions and workers'' rights around the world. This committee will work to address the growing dangers that extreme heat and climate-related hazards pose to workers, as well as finding solutions that balance both worker safety and the economic needs of employers and nations.',
  'Protecting Workers from Extreme Heat and Climate-Related Workplace Hazards',
  'junior', 'intermediate', 28, TRUE, 5
),
(
  'UNHCR—Expanding Refugees'' Access to Employment and Economic Opportunities (#8) (#10)',
  'The United Nations High Commissioner for Refugees works to protect refugees and those displaced by conflict, persecution, or humanitarian crises. This committee will investigate the challenges that refugees face in accessing employment and economic opportunities and develop strategies to promote self-sufficiency, protect workers'' rights, and support integration into host communities.',
  'Expanding Refugees'' Access to Employment and Economic Opportunities',
  'junior', 'intermediate', 28, TRUE, 6
),
(
  'WHO—Implementing Universal Healthcare Systems in Post-Conflict Zones (#3) (#16)',
  'The World Health Organization works to promote public health and strengthen healthcare systems all around the world. This committee will explore how nations recovering from conflict can rebuild their damaged healthcare systems, rebuild their medical personnel and supplies that they lack, and build long-term access to essential healthcare services.',
  'Implementing Universal Healthcare Systems in Post-Conflict Zones',
  'junior', 'intermediate', 28, TRUE, 7
),
(
  'UNICEF—Protecting Children''s Access to Education in Conflict-Affected Areas (#4) (#16)',
  'The United Nations International Children''s Emergency Fund works to protect the rights and well-being of children around the world. This committee will examine sustainable methods for the international community to protect the rights of children''s education when schools are damaged or disrupted by conflict.',
  'Protecting Children''s Access to Education in Conflict-Affected Areas',
  'junior', 'intermediate', 28, TRUE, 8
),
(
  'DISEC—Protecting Critical Infrastructure from State-Sponsored Cyberattacks (#9) (#16)',
  'The Disarmament and International Security Committee works to address threats to international peace and security, including those related to security challenges and the regulation of weapons. This committee will examine methods of protecting critical infrastructure, including healthcare, transportation, energy, and government systems, from cyberattacks by other nations'' governments, while also finding a balance between national security and international cooperation.',
  'Protecting Critical Infrastructure from State-Sponsored Cyberattacks',
  'junior', 'advanced', 28, TRUE, 9
),
(
  'Security Council—Preventing the Escalation of Territorial Disputes in the Arctic (#16)',
  'The United Nations Security Council works to maintain international peace and security. This committee will study the strategic competition in the Arctic as melting ice increases access to shipping routes and natural resources and develop strategies to avoid military conflicts and territorial disputes between these nations.',
  'Preventing the Escalation of Territorial Disputes in the Arctic',
  'junior', 'advanced', 15, TRUE, 10
),
(
  'UNESCO—Closing Global Education Gaps Beyond 2030 (#4) (#10)',
  'The United Nations Educational, Scientific and Cultural Organization works to promote international cooperation in education and increase access to quality learning. This committee will consider the future of global education beyond the 2030 Sustainable Development Agenda with the development of strategies to reduce inequalities in educational access, quality, and opportunity between and within nations.',
  'Closing Global Education Gaps Beyond 2030',
  'junior', 'advanced', 28, TRUE, 11
);

-- ─── API role grants (required for PostgREST / middleware role reads) ─────────

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated, service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO service_role;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role::text FROM public.profiles WHERE id = auth.uid();
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO service_role;

-- Done. Verify with:
-- SELECT conference, count(*) FROM committees GROUP BY conference;
-- SELECT conference, conference_name FROM registration_settings;
