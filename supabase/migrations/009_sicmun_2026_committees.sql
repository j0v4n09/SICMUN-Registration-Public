-- Replace committees with SICMUN IX HS (16) + MS/Jr (11) slate.
-- Also adds difficulty for Beginner / Intermediate / Advanced / Press Corps / Ad Hoc.

ALTER TABLE committees
  ADD COLUMN IF NOT EXISTS difficulty text NOT NULL DEFAULT 'intermediate';

-- Clear dependent assignment/preference data so committees can be replaced.
DELETE FROM committee_preferences;
DELETE FROM committee_assignments;
DELETE FROM committee_countries;
DELETE FROM committees;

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
