import {
  pgTable,
  uuid,
  text,
  timestamp,
  boolean,
  integer,
  jsonb,
  pgEnum,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";

export const userRoleEnum = pgEnum("user_role", [
  "admin",
  "sponsor",
  "delegate",
]);

export const registrationTypeEnum = pgEnum("registration_type", [
  "independent",
  "delegation_individual_pay",
  "delegation_school_pay",
]);

export const registrationStatusEnum = pgEnum("registration_status", [
  "draft",
  "pending_payment",
  "active",
  "cancelled",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "paid",
  "refunded",
  "cancelled",
  "failed",
]);

export const experienceLevelEnum = pgEnum("experience_level", [
  "beginner",
  "intermediate",
  "advanced",
]);

export const inviteTokenStatusEnum = pgEnum("invite_token_status", [
  "active",
  "used",
  "expired",
  "revoked",
]);

export const conferenceEnum = pgEnum("conference", [
  "junior",
  "high_school",
  "college",
  "ms_hs",
]);

export const profiles = pgTable("profiles", {
  id: uuid("id").primaryKey(),
  email: text("email").notNull(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  preferredName: text("preferred_name"),
  phone: text("phone"),
  role: userRoleEnum("role").notNull().default("delegate"),
  /** When true, admin receives Resend alerts for new registrations / roster adds. */
  notifyOnRegistrations: boolean("notify_on_registrations")
    .notNull()
    .default(false),
  avatarUrl: text("avatar_url"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const schools = pgTable("schools", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  address: text("address"),
  city: text("city"),
  state: text("state"),
  country: text("country"),
  zipCode: text("zip_code"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  conference: conferenceEnum("conference").notNull().default("high_school"),
  registrationType: registrationTypeEnum("registration_type")
    .notNull()
    .default("delegation_individual_pay"),
  sponsorId: uuid("sponsor_id").references(() => profiles.id),
  maxDelegates: integer("max_delegates"),
  /** Flowchart extras: dietary counts, sponsors attending, experience mix, etc. */
  registrationDetails: jsonb("registration_details").$type<Record<
    string,
    unknown
  >>(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const sponsors = pgTable("sponsors", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: uuid("profile_id")
    .notNull()
    .references(() => profiles.id, { onDelete: "cascade" }),
  schoolId: uuid("school_id")
    .notNull()
    .references(() => schools.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const delegates = pgTable(
  "delegates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    profileId: uuid("profile_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    schoolId: uuid("school_id").references(() => schools.id, {
      onDelete: "set null",
    }),
    conference: conferenceEnum("conference").notNull().default("high_school"),
    registrationType: registrationTypeEnum("registration_type").notNull(),
    registrationStatus: registrationStatusEnum("registration_status")
      .notNull()
      .default("draft"),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    preferredName: text("preferred_name"),
    email: text("email").notNull(),
    phone: text("phone"),
    schoolName: text("school_name"),
    country: text("country"),
    grade: text("grade"),
    dietaryRestrictions: text("dietary_restrictions"),
    accessibilityNeeds: text("accessibility_needs"),
    emergencyContactName: text("emergency_contact_name"),
    emergencyContactPhone: text("emergency_contact_phone"),
    guardianName: text("guardian_name"),
    guardianPhone: text("guardian_phone"),
    guardianEmail: text("guardian_email"),
    experienceLevel: experienceLevelEnum("experience_level"),
    policiesAcceptedAt: timestamp("policies_accepted_at", {
      withTimezone: true,
    }),
    checkedInAt: timestamp("checked_in_at", { withTimezone: true }),
    /** Flowchart extras: chaperones, questions/concerns, payment preference. */
    extraDetails: jsonb("extra_details").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("delegates_profile_id_unique").on(table.profileId),
    index("delegates_school_id_idx").on(table.schoolId),
    index("delegates_email_idx").on(table.email),
  ],
);

export const committees = pgTable("committees", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  description: text("description"),
  topic: text("topic"),
  conference: conferenceEnum("conference").notNull().default("high_school"),
  /** beginner | intermediate | advanced | press_corps | ad_hoc */
  difficulty: text("difficulty").notNull().default("intermediate"),
  /** en | es | both */
  language: text("language").notNull().default("en"),
  capacity: integer("capacity").notNull().default(30),
  chairName: text("chair_name"),
  isOpen: boolean("is_open").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const committeePreferences = pgTable(
  "committee_preferences",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    delegateId: uuid("delegate_id")
      .notNull()
      .references(() => delegates.id, { onDelete: "cascade" }),
    committeeId: uuid("committee_id")
      .notNull()
      .references(() => committees.id, { onDelete: "cascade" }),
    rank: integer("rank").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("committee_preferences_delegate_committee_unique").on(
      table.delegateId,
      table.committeeId,
    ),
    uniqueIndex("committee_preferences_delegate_rank_unique").on(
      table.delegateId,
      table.rank,
    ),
  ],
);

/** Country/delegation seats available inside a committee. */
export const committeeCountries = pgTable(
  "committee_countries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    committeeId: uuid("committee_id")
      .notNull()
      .references(() => committees.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("committee_countries_committee_name_unique").on(
      table.committeeId,
      table.name,
    ),
    index("committee_countries_committee_id_idx").on(table.committeeId),
  ],
);

export const committeeAssignments = pgTable(
  "committee_assignments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    delegateId: uuid("delegate_id")
      .notNull()
      .references(() => delegates.id, { onDelete: "cascade" }),
    committeeId: uuid("committee_id")
      .notNull()
      .references(() => committees.id, { onDelete: "cascade" }),
    countryId: uuid("country_id").references(() => committeeCountries.id, {
      onDelete: "set null",
    }),
    assignedBy: uuid("assigned_by").references(() => profiles.id, {
      onDelete: "set null",
    }),
    isManualOverride: boolean("is_manual_override").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("committee_assignments_delegate_unique").on(table.delegateId),
    // Postgres allows repeated NULLs, so unassigned delegates are unaffected
    // while a claimed country cannot go to two delegates.
    uniqueIndex("committee_assignments_country_unique").on(table.countryId),
  ],
);

/**
 * Admin allocates committee+country seats to a school; sponsors map delegates
 * onto those seats and submit into committee_assignments.
 */
export const schoolAssignmentSlots = pgTable(
  "school_assignment_slots",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    committeeId: uuid("committee_id")
      .notNull()
      .references(() => committees.id, { onDelete: "cascade" }),
    countryId: uuid("country_id")
      .notNull()
      .references(() => committeeCountries.id, { onDelete: "cascade" }),
    assignedDelegateId: uuid("assigned_delegate_id").references(
      () => delegates.id,
      { onDelete: "set null" },
    ),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("school_assignment_slots_country_unique").on(table.countryId),
    index("school_assignment_slots_school_id_idx").on(table.schoolId),
  ],
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    delegateId: uuid("delegate_id").references(() => delegates.id, {
      onDelete: "set null",
    }),
    schoolId: uuid("school_id").references(() => schools.id, {
      onDelete: "set null",
    }),
    stripeCheckoutSessionId: text("stripe_checkout_session_id"),
    stripePaymentIntentId: text("stripe_payment_intent_id"),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").notNull().default("usd"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    /** Sequential public invoice id (SICMUN-00001). Assigned at payment creation. */
    invoiceNumber: integer("invoice_number")
      .notNull()
      .default(sql`nextval('payment_invoice_number_seq')`),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("payments_delegate_id_idx").on(table.delegateId),
    index("payments_school_id_idx").on(table.schoolId),
    uniqueIndex("payments_stripe_checkout_session_unique").on(
      table.stripeCheckoutSessionId,
    ),
    uniqueIndex("payments_invoice_number_unique").on(table.invoiceNumber),
  ],
);

export const inviteTokens = pgTable(
  "invite_tokens",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    schoolId: uuid("school_id")
      .notNull()
      .references(() => schools.id, { onDelete: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    assignedEmail: text("assigned_email"),
    status: inviteTokenStatusEnum("status").notNull().default("active"),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { withTimezone: true }),
    usedByProfileId: uuid("used_by_profile_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => profiles.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("invite_tokens_token_hash_unique").on(table.tokenHash),
    index("invite_tokens_school_id_idx").on(table.schoolId),
  ],
);

export const registrationSettings = pgTable("registration_settings", {
  id: uuid("id").primaryKey().defaultRandom(),
  conference: conferenceEnum("conference").notNull().default("high_school"),
  conferenceName: text("conference_name")
    .notNull()
    .default("SICMUN IX (HS)"),
  conferenceDateStart: timestamp("conference_date_start", {
    withTimezone: true,
  }),
  conferenceDateEnd: timestamp("conference_date_end", { withTimezone: true }),
  registrationOpen: boolean("registration_open").notNull().default(false),
  registrationClose: timestamp("registration_close", { withTimezone: true }),
  independentDelegateFeeCents: integer("independent_delegate_fee_cents")
    .notNull()
    .default(12000),
  delegationDelegateFeeCents: integer("delegation_delegate_fee_cents")
    .notNull()
    .default(7500),
  earlyBirdDeadline: timestamp("early_bird_deadline", { withTimezone: true }),
  earlyBirdDiscountCents: integer("early_bird_discount_cents")
    .notNull()
    .default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    actorId: uuid("actor_id").references(() => profiles.id, {
      onDelete: "set null",
    }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("audit_logs_actor_id_idx").on(table.actorId),
    index("audit_logs_entity_idx").on(table.entityType, table.entityId),
    index("audit_logs_created_at_idx").on(table.createdAt),
  ],
);

export const profilesRelations = relations(profiles, ({ many }) => ({
  sponsors: many(sponsors),
  delegates: many(delegates),
}));

export const schoolsRelations = relations(schools, ({ one, many }) => ({
  sponsor: one(profiles, {
    fields: [schools.sponsorId],
    references: [profiles.id],
  }),
  delegates: many(delegates),
  inviteTokens: many(inviteTokens),
  payments: many(payments),
  assignmentSlots: many(schoolAssignmentSlots),
}));

export const delegatesRelations = relations(delegates, ({ one, many }) => ({
  profile: one(profiles, {
    fields: [delegates.profileId],
    references: [profiles.id],
  }),
  school: one(schools, {
    fields: [delegates.schoolId],
    references: [schools.id],
  }),
  committeePreferences: many(committeePreferences),
  committeeAssignment: one(committeeAssignments),
  payments: many(payments),
}));

export const committeesRelations = relations(committees, ({ many }) => ({
  preferences: many(committeePreferences),
  assignments: many(committeeAssignments),
  countries: many(committeeCountries),
}));

export const committeeCountriesRelations = relations(
  committeeCountries,
  ({ one, many }) => ({
    committee: one(committees, {
      fields: [committeeCountries.committeeId],
      references: [committees.id],
    }),
    schoolSlots: many(schoolAssignmentSlots),
  }),
);

export const schoolAssignmentSlotsRelations = relations(
  schoolAssignmentSlots,
  ({ one }) => ({
    school: one(schools, {
      fields: [schoolAssignmentSlots.schoolId],
      references: [schools.id],
    }),
    committee: one(committees, {
      fields: [schoolAssignmentSlots.committeeId],
      references: [committees.id],
    }),
    country: one(committeeCountries, {
      fields: [schoolAssignmentSlots.countryId],
      references: [committeeCountries.id],
    }),
    assignedDelegate: one(delegates, {
      fields: [schoolAssignmentSlots.assignedDelegateId],
      references: [delegates.id],
    }),
  }),
);

export const committeePreferencesRelations = relations(
  committeePreferences,
  ({ one }) => ({
    delegate: one(delegates, {
      fields: [committeePreferences.delegateId],
      references: [delegates.id],
    }),
    committee: one(committees, {
      fields: [committeePreferences.committeeId],
      references: [committees.id],
    }),
  }),
);

export const committeeAssignmentsRelations = relations(
  committeeAssignments,
  ({ one }) => ({
    delegate: one(delegates, {
      fields: [committeeAssignments.delegateId],
      references: [delegates.id],
    }),
    committee: one(committees, {
      fields: [committeeAssignments.committeeId],
      references: [committees.id],
    }),
    country: one(committeeCountries, {
      fields: [committeeAssignments.countryId],
      references: [committeeCountries.id],
    }),
    assignedByProfile: one(profiles, {
      fields: [committeeAssignments.assignedBy],
      references: [profiles.id],
    }),
  }),
);

export const paymentsRelations = relations(payments, ({ one }) => ({
  delegate: one(delegates, {
    fields: [payments.delegateId],
    references: [delegates.id],
  }),
  school: one(schools, {
    fields: [payments.schoolId],
    references: [schools.id],
  }),
}));

export const inviteTokensRelations = relations(inviteTokens, ({ one }) => ({
  school: one(schools, {
    fields: [inviteTokens.schoolId],
    references: [schools.id],
  }),
  createdByProfile: one(profiles, {
    fields: [inviteTokens.createdBy],
    references: [profiles.id],
  }),
  usedByProfile: one(profiles, {
    fields: [inviteTokens.usedByProfileId],
    references: [profiles.id],
  }),
}));
