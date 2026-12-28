"use server";

import { revalidatePath } from "next/cache";
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  ne,
  or,
  sql,
} from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/action-result";
import {
  committeeAudienceValues,
  registrationConferenceValues,
  type CommitteeAudience,
  type Conference,
} from "@/lib/conferences";
import {
  COMMITTEE_DIFFICULTIES,
  COMMITTEE_LANGUAGES,
} from "@/lib/committees";
import { paymentMethodFromMetadata } from "@/lib/payment-status";
import { displayInvoiceNumber } from "@/lib/emails/invoice-data";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";
import { applyAdditionalDelegateSeats } from "@/lib/payments/apply-additional-delegates";

const conferenceSchema = z.enum(registrationConferenceValues);
const committeeAudienceSchema = z.enum(committeeAudienceValues);
const committeeLanguageSchema = z.enum(COMMITTEE_LANGUAGES);

async function requireAdmin() {
  const { user } = await getCurrentUser();

  if (!user) {
    throw new Error("You must be signed in");
  }

  const db = getDb();
  const [profile] = await db
    .select({ role: schema.profiles.role })
    .from(schema.profiles)
    .where(eq(schema.profiles.id, user.id))
    .limit(1);

  if (profile?.role !== "admin") {
    throw new Error("Admin access required");
  }

  return user;
}

export async function getMyAdminNotificationPreference(): Promise<
  ActionResult<{ enabled: boolean; email: string }>
> {
  try {
    const user = await requireAdmin();
    const db = getDb();
    const [profile] = await db
      .select({
        email: schema.profiles.email,
        notifyOnRegistrations: schema.profiles.notifyOnRegistrations,
      })
      .from(schema.profiles)
      .where(eq(schema.profiles.id, user.id))
      .limit(1);

    if (!profile) {
      throw new Error("Profile not found");
    }

    return {
      success: true,
      data: {
        enabled: profile.notifyOnRegistrations,
        email: profile.email,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load notification preference",
    };
  }
}

export async function setMyAdminNotificationPreference(
  enabled: boolean,
): Promise<ActionResult<{ enabled: boolean }>> {
  try {
    const user = await requireAdmin();
    const db = getDb();
    await db
      .update(schema.profiles)
      .set({
        notifyOnRegistrations: Boolean(enabled),
        updatedAt: new Date(),
      })
      .where(eq(schema.profiles.id, user.id));

    revalidatePath("/dashboard/admin");
    return { success: true, data: { enabled: Boolean(enabled) } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update notification preference",
    };
  }
}

export type AdminDashboardStats = {
  totalDelegates: number;
  totalSchools: number;
  pendingRegistrations: number;
  paidRegistrations: number;
  revenueCents: number;
  registrationsToday: number;
  checkedIn: number;
  activeInvites: number;
};

export type AdminActivityItem = {
  id: string;
  label: string;
  detail: string;
  createdAt: Date;
};

const committeeSchema = z.object({
  name: z.string().min(2).max(300),
  description: z.string().max(4000).optional().or(z.literal("")),
  topic: z.string().max(500).optional().or(z.literal("")),
  conference: committeeAudienceSchema,
  difficulty: z.enum(COMMITTEE_DIFFICULTIES).default("intermediate"),
  language: committeeLanguageSchema.default("en"),
  capacity: z.coerce.number().int().min(1).max(500),
  chairName: z.string().max(200).optional().or(z.literal("")),
  isOpen: z.boolean().default(true),
  sortOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export type CommitteeInput = z.infer<typeof committeeSchema>;

export async function getAdminDashboardStats(
  conference?: Conference,
): Promise<ActionResult<AdminDashboardStats>> {
  try {
    await requireAdmin();
    const db = getDb();
    const conferenceFilter = conference
      ? eq(schema.delegates.conference, conference)
      : undefined;

    const [delegateStats] = await db
      .select({
        total: count(),
        pending: sql<number>`count(*) filter (where ${schema.delegates.registrationStatus} = 'pending_payment')`,
        paid: sql<number>`count(*) filter (where ${schema.delegates.registrationStatus} = 'active')`,
        checkedIn: sql<number>`count(*) filter (where ${schema.delegates.checkedInAt} is not null)`,
      })
      .from(schema.delegates)
      .where(conferenceFilter);

    const schoolWhere = conference
      ? eq(schema.schools.conference, conference)
      : undefined;
    const [schoolStats] = await db
      .select({ total: count() })
      .from(schema.schools)
      .where(schoolWhere);

    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);

    const todayWhere = conferenceFilter
      ? and(
          conferenceFilter,
          gte(schema.delegates.createdAt, startOfDay),
        )
      : gte(schema.delegates.createdAt, startOfDay);

    const [todayStats] = await db
      .select({ total: count() })
      .from(schema.delegates)
      .where(todayWhere);

    const paymentRows = await db
      .select({
        amountCents: schema.payments.amountCents,
        status: schema.payments.status,
        delegateConference: schema.delegates.conference,
      })
      .from(schema.payments)
      .leftJoin(
        schema.delegates,
        eq(schema.payments.delegateId, schema.delegates.id),
      );

    const revenueCents = paymentRows
      .filter((row) => {
        if (row.status !== "paid") return false;
        if (!conference) return true;
        return row.delegateConference === conference;
      })
      .reduce((sum, row) => sum + row.amountCents, 0);

    const inviteRows = await db
      .select({
        status: schema.inviteTokens.status,
        expiresAt: schema.inviteTokens.expiresAt,
        schoolConference: schema.schools.conference,
      })
      .from(schema.inviteTokens)
      .innerJoin(
        schema.schools,
        eq(schema.inviteTokens.schoolId, schema.schools.id),
      );

    const now = new Date();
    const activeInvites = inviteRows.filter((row) => {
      if (row.status !== "active" || new Date(row.expiresAt) <= now) return false;
      if (!conference) return true;
      return row.schoolConference === conference;
    }).length;

    return {
      success: true,
      data: {
        totalDelegates: Number(delegateStats?.total ?? 0),
        totalSchools: Number(schoolStats?.total ?? 0),
        pendingRegistrations: Number(delegateStats?.pending ?? 0),
        paidRegistrations: Number(delegateStats?.paid ?? 0),
        revenueCents,
        registrationsToday: Number(todayStats?.total ?? 0),
        checkedIn: Number(delegateStats?.checkedIn ?? 0),
        activeInvites,
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load stats",
    };
  }
}

export async function getAdminRecentActivity(): Promise<
  ActionResult<AdminActivityItem[]>
> {
  try {
    await requireAdmin();
    const db = getDb();

    const recentDelegates = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        status: schema.delegates.registrationStatus,
        conference: schema.delegates.conference,
        createdAt: schema.delegates.createdAt,
      })
      .from(schema.delegates)
      .orderBy(desc(schema.delegates.createdAt))
      .limit(8);

    return {
      success: true,
      data: recentDelegates.map((row) => ({
        id: row.id,
        label: `${row.firstName} ${row.lastName}`,
        detail: `${row.conference === "junior" ? "Jr." : "HS"} · ${row.status}`,
        createdAt: row.createdAt,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load activity",
    };
  }
}

export async function listAdminDelegates(options?: {
  conference?: Conference;
  search?: string;
}): Promise<
  ActionResult<
    Array<{
      id: string;
      firstName: string;
      lastName: string;
      preferredName: string | null;
      email: string;
      phone: string | null;
      conference: Conference;
      grade: string | null;
      country: string | null;
      schoolName: string | null;
      registrationType: string;
      registrationStatus: string;
      experienceLevel: string | null;
      dietaryRestrictions: string | null;
      accessibilityNeeds: string | null;
      emergencyContactName: string | null;
      emergencyContactPhone: string | null;
      guardianName: string | null;
      guardianPhone: string | null;
      guardianEmail: string | null;
      policiesAcceptedAt: Date | null;
      checkedInAt: Date | null;
      createdAt: Date;
    }>
  >
> {
  try {
    await requireAdmin();
    const db = getDb();
    const filters = [];

    if (options?.conference) {
      filters.push(eq(schema.delegates.conference, options.conference));
    }
    if (options?.search?.trim()) {
      const q = `%${options.search.trim()}%`;
      filters.push(
        or(
          ilike(schema.delegates.firstName, q),
          ilike(schema.delegates.lastName, q),
          ilike(schema.delegates.email, q),
          ilike(schema.delegates.schoolName, q),
        ),
      );
    }

    const rows = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        preferredName: schema.delegates.preferredName,
        email: schema.delegates.email,
        phone: schema.delegates.phone,
        conference: schema.delegates.conference,
        grade: schema.delegates.grade,
        country: schema.delegates.country,
        schoolName: schema.delegates.schoolName,
        registrationType: schema.delegates.registrationType,
        registrationStatus: schema.delegates.registrationStatus,
        experienceLevel: schema.delegates.experienceLevel,
        dietaryRestrictions: schema.delegates.dietaryRestrictions,
        accessibilityNeeds: schema.delegates.accessibilityNeeds,
        emergencyContactName: schema.delegates.emergencyContactName,
        emergencyContactPhone: schema.delegates.emergencyContactPhone,
        guardianName: schema.delegates.guardianName,
        guardianPhone: schema.delegates.guardianPhone,
        guardianEmail: schema.delegates.guardianEmail,
        policiesAcceptedAt: schema.delegates.policiesAcceptedAt,
        checkedInAt: schema.delegates.checkedInAt,
        createdAt: schema.delegates.createdAt,
      })
      .from(schema.delegates)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(schema.delegates.createdAt));

    return { success: true, data: rows };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to list delegates",
    };
  }
}

export type AdminDelegateDetail = {
  delegate: {
    id: string;
    firstName: string;
    lastName: string;
    preferredName: string | null;
    email: string;
    phone: string | null;
    conference: Conference;
    registrationType: string;
    registrationStatus: string;
    schoolName: string | null;
    country: string | null;
    grade: string | null;
    experienceLevel: string | null;
    dietaryRestrictions: string | null;
    accessibilityNeeds: string | null;
    emergencyContactName: string | null;
    emergencyContactPhone: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
    guardianEmail: string | null;
    policiesAcceptedAt: Date | null;
    checkedInAt: Date | null;
    extraDetails: Record<string, unknown> | null;
    createdAt: Date;
    updatedAt: Date;
  };
  school: {
    id: string;
    name: string;
    city: string | null;
    state: string | null;
    country: string | null;
    contactEmail: string | null;
    contactPhone: string | null;
  } | null;
  committee: {
    name: string;
    topic: string | null;
    chairName: string | null;
    countryName: string | null;
    isManualOverride: boolean;
  } | null;
  preferences: Array<{ rank: number; committeeName: string }>;
  payments: Array<{
    id: string;
    amountCents: number;
    currency: string;
    status: string;
    method: "card" | "check";
    stripeCheckoutSessionId: string | null;
    createdAt: Date;
  }>;
};

export async function getAdminDelegateDetail(
  delegateId: string,
): Promise<ActionResult<AdminDelegateDetail>> {
  try {
    await requireAdmin();

    if (!z.string().uuid().safeParse(delegateId).success) {
      throw new Error("Invalid delegate id");
    }

    const db = getDb();

    const [delegate] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.id, delegateId))
      .limit(1);

    if (!delegate) {
      throw new Error("Delegate not found");
    }

    const [school] = delegate.schoolId
      ? await db
          .select({
            id: schema.schools.id,
            name: schema.schools.name,
            city: schema.schools.city,
            state: schema.schools.state,
            country: schema.schools.country,
            contactEmail: schema.schools.contactEmail,
            contactPhone: schema.schools.contactPhone,
          })
          .from(schema.schools)
          .where(eq(schema.schools.id, delegate.schoolId))
          .limit(1)
      : [];

    const [assignment] = await db
      .select({
        name: schema.committees.name,
        topic: schema.committees.topic,
        chairName: schema.committees.chairName,
        countryName: schema.committeeCountries.name,
        isManualOverride: schema.committeeAssignments.isManualOverride,
      })
      .from(schema.committeeAssignments)
      .innerJoin(
        schema.committees,
        eq(schema.committeeAssignments.committeeId, schema.committees.id),
      )
      .leftJoin(
        schema.committeeCountries,
        eq(schema.committeeAssignments.countryId, schema.committeeCountries.id),
      )
      .where(eq(schema.committeeAssignments.delegateId, delegateId))
      .limit(1);

    const preferences = await db
      .select({
        rank: schema.committeePreferences.rank,
        committeeName: schema.committees.name,
      })
      .from(schema.committeePreferences)
      .innerJoin(
        schema.committees,
        eq(schema.committeePreferences.committeeId, schema.committees.id),
      )
      .where(eq(schema.committeePreferences.delegateId, delegateId))
      .orderBy(asc(schema.committeePreferences.rank));

    const payments = await db
      .select({
        id: schema.payments.id,
        amountCents: schema.payments.amountCents,
        currency: schema.payments.currency,
        status: schema.payments.status,
        stripeCheckoutSessionId: schema.payments.stripeCheckoutSessionId,
        metadata: schema.payments.metadata,
        createdAt: schema.payments.createdAt,
      })
      .from(schema.payments)
      .where(eq(schema.payments.delegateId, delegateId))
      .orderBy(desc(schema.payments.createdAt));

    return {
      success: true,
      data: {
        delegate: {
          id: delegate.id,
          firstName: delegate.firstName,
          lastName: delegate.lastName,
          preferredName: delegate.preferredName,
          email: delegate.email,
          phone: delegate.phone,
          conference: delegate.conference,
          registrationType: delegate.registrationType,
          registrationStatus: delegate.registrationStatus,
          schoolName: delegate.schoolName,
          country: delegate.country,
          grade: delegate.grade,
          experienceLevel: delegate.experienceLevel,
          dietaryRestrictions: delegate.dietaryRestrictions,
          accessibilityNeeds: delegate.accessibilityNeeds,
          emergencyContactName: delegate.emergencyContactName,
          emergencyContactPhone: delegate.emergencyContactPhone,
          guardianName: delegate.guardianName,
          guardianPhone: delegate.guardianPhone,
          guardianEmail: delegate.guardianEmail,
          policiesAcceptedAt: delegate.policiesAcceptedAt,
          checkedInAt: delegate.checkedInAt,
          extraDetails: delegate.extraDetails ?? null,
          createdAt: delegate.createdAt,
          updatedAt: delegate.updatedAt,
        },
        school: school ?? null,
        committee: assignment ?? null,
        preferences,
        payments: payments.map((payment) => ({
          id: payment.id,
          amountCents: payment.amountCents,
          currency: payment.currency,
          status: payment.status,
          method: paymentMethodFromMetadata(
            payment.metadata,
            payment.stripeCheckoutSessionId,
          ),
          stripeCheckoutSessionId: payment.stripeCheckoutSessionId,
          createdAt: payment.createdAt,
        })),
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load delegate",
    };
  }
}

export async function listAdminSchools(): Promise<
  ActionResult<
    Array<{
      id: string;
      name: string;
      conference: Conference;
      contactEmail: string | null;
      contactPhone: string | null;
      city: string | null;
      state: string | null;
      sponsorId: string | null;
      maxDelegates: number | null;
      delegateCount: number;
      createdAt: Date;
    }>
  >
> {
  try {
    await requireAdmin();
    const db = getDb();
    const rows = await db
      .select({
        id: schema.schools.id,
        name: schema.schools.name,
        conference: schema.schools.conference,
        contactEmail: schema.schools.contactEmail,
        contactPhone: schema.schools.contactPhone,
        city: schema.schools.city,
        state: schema.schools.state,
        sponsorId: schema.schools.sponsorId,
        maxDelegates: schema.schools.maxDelegates,
        createdAt: schema.schools.createdAt,
      })
      .from(schema.schools)
      .orderBy(asc(schema.schools.name));

    const counts = await db
      .select({
        schoolId: schema.delegates.schoolId,
        total: count(),
      })
      .from(schema.delegates)
      .where(sql`${schema.delegates.schoolId} is not null`)
      .groupBy(schema.delegates.schoolId);

    const countBySchool = new Map(
      counts
        .filter((row): row is { schoolId: string; total: number } =>
          Boolean(row.schoolId),
        )
        .map((row) => [row.schoolId, Number(row.total)]),
    );

    return {
      success: true,
      data: rows.map((row) => ({
        ...row,
        delegateCount: countBySchool.get(row.id) ?? 0,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to list schools",
    };
  }
}

export async function getAdminSchoolDetail(
  schoolId: string,
): Promise<
  ActionResult<{
    school: {
      id: string;
      name: string;
      conference: Conference;
      address: string | null;
      city: string | null;
      state: string | null;
      country: string | null;
      zipCode: string | null;
      contactEmail: string | null;
      contactPhone: string | null;
      maxDelegates: number | null;
      registrationDetails: unknown;
      createdAt: Date;
    };
    sponsor: {
      email: string;
      firstName: string | null;
      lastName: string | null;
      phone: string | null;
    } | null;
    delegates: Array<{
      id: string;
      firstName: string;
      lastName: string;
      preferredName: string | null;
      email: string;
      phone: string | null;
      grade: string | null;
      experienceLevel: string | null;
      dietaryRestrictions: string | null;
      emergencyContactName: string | null;
      emergencyContactPhone: string | null;
      registrationStatus: string;
      createdAt: Date;
      preferences: Array<{ rank: number; committeeName: string }>;
    }>;
    payments: Array<{
      id: string;
      invoiceNumber: string;
      amountCents: number;
      currency: string;
      status: string;
      method: "card" | "check";
      createdAt: Date;
      updatedAt: Date;
      canAcceptCheck: boolean;
    }>;
  }>
> {
  try {
    await requireAdmin();

    if (!z.string().uuid().safeParse(schoolId).success) {
      throw new Error("Invalid school id");
    }

    const db = getDb();
    const [school] = await db
      .select()
      .from(schema.schools)
      .where(eq(schema.schools.id, schoolId))
      .limit(1);

    if (!school) {
      throw new Error("School not found");
    }

    const [sponsor] = school.sponsorId
      ? await db
          .select({
            email: schema.profiles.email,
            firstName: schema.profiles.firstName,
            lastName: schema.profiles.lastName,
            phone: schema.profiles.phone,
          })
          .from(schema.profiles)
          .where(eq(schema.profiles.id, school.sponsorId))
          .limit(1)
      : [];

    const delegates = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        preferredName: schema.delegates.preferredName,
        email: schema.delegates.email,
        phone: schema.delegates.phone,
        grade: schema.delegates.grade,
        experienceLevel: schema.delegates.experienceLevel,
        dietaryRestrictions: schema.delegates.dietaryRestrictions,
        emergencyContactName: schema.delegates.emergencyContactName,
        emergencyContactPhone: schema.delegates.emergencyContactPhone,
        registrationStatus: schema.delegates.registrationStatus,
        createdAt: schema.delegates.createdAt,
      })
      .from(schema.delegates)
      .where(eq(schema.delegates.schoolId, schoolId))
      .orderBy(asc(schema.delegates.lastName), asc(schema.delegates.firstName));

    const delegateIds = delegates.map((d) => d.id);
    const prefsByDelegate = new Map<
      string,
      Array<{ rank: number; committeeName: string }>
    >();

    if (delegateIds.length > 0) {
      const preferenceRows = await db
        .select({
          delegateId: schema.committeePreferences.delegateId,
          rank: schema.committeePreferences.rank,
          committeeName: schema.committees.name,
        })
        .from(schema.committeePreferences)
        .innerJoin(
          schema.committees,
          eq(schema.committeePreferences.committeeId, schema.committees.id),
        )
        .where(inArray(schema.committeePreferences.delegateId, delegateIds))
        .orderBy(asc(schema.committeePreferences.rank));

      for (const row of preferenceRows) {
        const list = prefsByDelegate.get(row.delegateId) ?? [];
        list.push({ rank: row.rank, committeeName: row.committeeName });
        prefsByDelegate.set(row.delegateId, list);
      }
    }

    const paymentRows = await db
      .select({
        id: schema.payments.id,
        invoiceNumber: schema.payments.invoiceNumber,
        amountCents: schema.payments.amountCents,
        currency: schema.payments.currency,
        status: schema.payments.status,
        metadata: schema.payments.metadata,
        stripeCheckoutSessionId: schema.payments.stripeCheckoutSessionId,
        createdAt: schema.payments.createdAt,
        updatedAt: schema.payments.updatedAt,
      })
      .from(schema.payments)
      .where(eq(schema.payments.schoolId, schoolId))
      .orderBy(desc(schema.payments.createdAt));

    return {
      success: true,
      data: {
        school: {
          id: school.id,
          name: school.name,
          conference: school.conference,
          address: school.address,
          city: school.city,
          state: school.state,
          country: school.country,
          zipCode: school.zipCode,
          contactEmail: school.contactEmail,
          contactPhone: school.contactPhone,
          maxDelegates: school.maxDelegates,
          registrationDetails: school.registrationDetails,
          createdAt: school.createdAt,
        },
        sponsor: sponsor ?? null,
        delegates: delegates.map((delegate) => ({
          ...delegate,
          preferences: prefsByDelegate.get(delegate.id) ?? [],
        })),
        payments: paymentRows.map((payment) => {
          const method = paymentMethodFromMetadata(
            payment.metadata,
            payment.stripeCheckoutSessionId,
          );
          return {
            id: payment.id,
            invoiceNumber: displayInvoiceNumber(
              payment.invoiceNumber,
              payment.id,
            ),
            amountCents: payment.amountCents,
            currency: payment.currency,
            status: payment.status,
            method,
            createdAt: payment.createdAt,
            updatedAt: payment.updatedAt,
            canAcceptCheck: payment.status === "pending" && method === "check",
          };
        }),
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load school detail",
    };
  }
}

export type AdminPaymentRow = {
  id: string;
  invoiceNumber: string;
  amountCents: number;
  status: string;
  currency: string;
  method: "card" | "check";
  payerName: string;
  schoolName: string | null;
  schoolId: string | null;
  delegateId: string | null;
  createdAt: Date;
  updatedAt: Date;
  canAcceptCheck: boolean;
};

export async function listAdminPayments(): Promise<
  ActionResult<AdminPaymentRow[]>
> {
  try {
    await requireAdmin();
    const db = getDb();
    const rows = await db
      .select({
        id: schema.payments.id,
        invoiceNumber: schema.payments.invoiceNumber,
        amountCents: schema.payments.amountCents,
        status: schema.payments.status,
        currency: schema.payments.currency,
        schoolId: schema.payments.schoolId,
        delegateId: schema.payments.delegateId,
        metadata: schema.payments.metadata,
        stripeCheckoutSessionId: schema.payments.stripeCheckoutSessionId,
        createdAt: schema.payments.createdAt,
        updatedAt: schema.payments.updatedAt,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        schoolName: schema.schools.name,
      })
      .from(schema.payments)
      .leftJoin(
        schema.delegates,
        eq(schema.payments.delegateId, schema.delegates.id),
      )
      .leftJoin(schema.schools, eq(schema.payments.schoolId, schema.schools.id))
      .orderBy(desc(schema.payments.createdAt));

    return {
      success: true,
      data: rows.map((row) => {
        const method = paymentMethodFromMetadata(
          row.metadata,
          row.stripeCheckoutSessionId,
        );
        const delegateName =
          row.firstName && row.lastName
            ? `${row.firstName} ${row.lastName}`
            : null;
        return {
          id: row.id,
          invoiceNumber: displayInvoiceNumber(row.invoiceNumber, row.id),
          amountCents: row.amountCents,
          status: row.status,
          currency: row.currency,
          method,
          payerName: delegateName ?? row.schoolName ?? "Unknown payer",
          schoolName: row.schoolName,
          schoolId: row.schoolId,
          delegateId: row.delegateId,
          createdAt: row.createdAt,
          updatedAt: row.updatedAt,
          canAcceptCheck: row.status === "pending" && method === "check",
        };
      }),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to list payments",
    };
  }
}

export async function markCheckPaymentReceived(
  paymentId: string,
): Promise<ActionResult<{ accepted: true }>> {
  try {
    await requireAdmin();

    if (!z.string().uuid().safeParse(paymentId).success) {
      throw new Error("Invalid payment id");
    }

    const db = getDb();
    const [payment] = await db
      .select()
      .from(schema.payments)
      .where(eq(schema.payments.id, paymentId))
      .limit(1);

    if (!payment) {
      throw new Error("Payment not found");
    }

    const method = paymentMethodFromMetadata(
      payment.metadata,
      payment.stripeCheckoutSessionId,
    );
    if (method !== "check") {
      throw new Error("Only check payments can be marked received");
    }
    if (payment.status === "paid") {
      await applyAdditionalDelegateSeats(payment.id);
      return { success: true, data: { accepted: true } };
    }
    if (payment.status !== "pending") {
      throw new Error("This payment is no longer pending");
    }

    const metadata = {
      ...((payment.metadata ?? {}) as Record<string, unknown>),
      paymentMethod: "check",
      acceptedAt: new Date().toISOString(),
    };

    await db
      .update(schema.payments)
      .set({
        status: "paid",
        metadata,
        updatedAt: new Date(),
      })
      .where(eq(schema.payments.id, payment.id));

    await applyAdditionalDelegateSeats(payment.id);

    if (payment.delegateId) {
      await db
        .update(schema.delegates)
        .set({
          registrationStatus: "active",
          updatedAt: new Date(),
        })
        .where(eq(schema.delegates.id, payment.delegateId));
    }

    if (payment.schoolId) {
      const meta = (payment.metadata ?? {}) as {
        unpaidDelegateIds?: string[];
      };
      const unpaidIds = Array.isArray(meta.unpaidDelegateIds)
        ? meta.unpaidDelegateIds
        : [];

      if (unpaidIds.length > 0) {
        await db
          .update(schema.delegates)
          .set({
            registrationStatus: "active",
            updatedAt: new Date(),
          })
          .where(inArray(schema.delegates.id, unpaidIds));
      } else {
        await db
          .update(schema.delegates)
          .set({
            registrationStatus: "active",
            updatedAt: new Date(),
          })
          .where(
            and(
              eq(schema.delegates.schoolId, payment.schoolId),
              ne(schema.delegates.registrationStatus, "active"),
            ),
          );
      }
    }

    try {
      await sendPaymentInvoiceEmail({
        paymentId: payment.id,
        variant: "paid",
      });
    } catch (emailError) {
      console.error("Check-accepted invoice email failed:", emailError);
    }

    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/admin/payments");
    revalidatePath("/dashboard/admin/delegates");
    revalidatePath("/dashboard/delegate");
    revalidatePath("/dashboard/sponsor");

    return { success: true, data: { accepted: true } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to mark check as received",
    };
  }
}

export async function listAdminInvites(): Promise<
  ActionResult<
    Array<{
      id: string;
      schoolName: string;
      conference: Conference;
      assignedEmail: string | null;
      status: string;
      expiresAt: Date;
      createdAt: Date;
    }>
  >
> {
  try {
    await requireAdmin();
    const db = getDb();
    const rows = await db
      .select({
        id: schema.inviteTokens.id,
        assignedEmail: schema.inviteTokens.assignedEmail,
        status: schema.inviteTokens.status,
        expiresAt: schema.inviteTokens.expiresAt,
        createdAt: schema.inviteTokens.createdAt,
        schoolName: schema.schools.name,
        conference: schema.schools.conference,
      })
      .from(schema.inviteTokens)
      .innerJoin(
        schema.schools,
        eq(schema.inviteTokens.schoolId, schema.schools.id),
      )
      .orderBy(desc(schema.inviteTokens.createdAt));

    return { success: true, data: rows };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to list invites",
    };
  }
}

export async function listAdminSponsors(): Promise<
  ActionResult<
    Array<{
      id: string;
      email: string;
      firstName: string | null;
      lastName: string | null;
      schoolName: string;
      conference: Conference;
      createdAt: Date;
    }>
  >
> {
  try {
    await requireAdmin();
    const db = getDb();
    const rows = await db
      .select({
        id: schema.sponsors.id,
        email: schema.profiles.email,
        firstName: schema.profiles.firstName,
        lastName: schema.profiles.lastName,
        schoolName: schema.schools.name,
        conference: schema.schools.conference,
        createdAt: schema.sponsors.createdAt,
      })
      .from(schema.sponsors)
      .innerJoin(
        schema.profiles,
        eq(schema.sponsors.profileId, schema.profiles.id),
      )
      .innerJoin(
        schema.schools,
        eq(schema.sponsors.schoolId, schema.schools.id),
      )
      .orderBy(desc(schema.sponsors.createdAt));

    return { success: true, data: rows };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to list sponsors",
    };
  }
}

export async function listCommittees(conference?: Conference): Promise<
  ActionResult<
    Array<{
      id: string;
      name: string;
      description: string | null;
      topic: string | null;
      conference: CommitteeAudience;
      difficulty: string;
      language: string;
      capacity: number;
      chairName: string | null;
      isOpen: boolean;
      sortOrder: number;
      assignedCount: number;
      countries: string[];
    }>
  >
> {
  try {
    await requireAdmin();
    const db = getDb();

    const committees = await db
      .select()
      .from(schema.committees)
      .where(
        conference ? eq(schema.committees.conference, conference) : undefined,
      )
      .orderBy(
        asc(schema.committees.conference),
        asc(schema.committees.sortOrder),
        asc(schema.committees.name),
      );

    const assignments = await db
      .select({
        committeeId: schema.committeeAssignments.committeeId,
        total: count(),
      })
      .from(schema.committeeAssignments)
      .groupBy(schema.committeeAssignments.committeeId);

    const counts = new Map(
      assignments.map((row) => [row.committeeId, Number(row.total)]),
    );

    const countryRows = await db
      .select({
        committeeId: schema.committeeCountries.committeeId,
        name: schema.committeeCountries.name,
      })
      .from(schema.committeeCountries)
      .orderBy(
        asc(schema.committeeCountries.sortOrder),
        asc(schema.committeeCountries.name),
      );

    const countriesByCommittee = new Map<string, string[]>();
    for (const row of countryRows) {
      const list = countriesByCommittee.get(row.committeeId) ?? [];
      list.push(row.name);
      countriesByCommittee.set(row.committeeId, list);
    }

    return {
      success: true,
      data: committees.map((committee) => ({
        id: committee.id,
        name: committee.name,
        description: committee.description,
        topic: committee.topic,
        conference: committee.conference as CommitteeAudience,
        difficulty: committee.difficulty,
        language: committee.language,
        capacity: committee.capacity,
        chairName: committee.chairName,
        isOpen: committee.isOpen,
        sortOrder: committee.sortOrder,
        assignedCount: counts.get(committee.id) ?? 0,
        countries: countriesByCommittee.get(committee.id) ?? [],
      })),
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to list committees",
    };
  }
}

export async function createCommittee(
  input: CommitteeInput,
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireAdmin();
    const parsed = committeeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid committee",
      };
    }

    const db = getDb();
    const [created] = await db
      .insert(schema.committees)
      .values({
        name: parsed.data.name,
        description: parsed.data.description || null,
        topic: parsed.data.topic || null,
        conference: parsed.data.conference,
        difficulty: parsed.data.difficulty,
        language: parsed.data.language,
        capacity: parsed.data.capacity,
        chairName: parsed.data.chairName || null,
        isOpen: parsed.data.isOpen,
        sortOrder: parsed.data.sortOrder,
      })
      .returning({ id: schema.committees.id });

    revalidatePath("/dashboard/admin");
    return { success: true, data: { id: created!.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create committee",
    };
  }
}

export async function updateCommittee(
  id: string,
  input: CommitteeInput,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const parsed = committeeSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid committee",
      };
    }

    const db = getDb();
    await db
      .update(schema.committees)
      .set({
        name: parsed.data.name,
        description: parsed.data.description || null,
        topic: parsed.data.topic || null,
        conference: parsed.data.conference,
        difficulty: parsed.data.difficulty,
        language: parsed.data.language,
        capacity: parsed.data.capacity,
        chairName: parsed.data.chairName || null,
        isOpen: parsed.data.isOpen,
        sortOrder: parsed.data.sortOrder,
        updatedAt: new Date(),
      })
      .where(eq(schema.committees.id, id));

    revalidatePath("/dashboard/admin");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update committee",
    };
  }
}

export async function deleteCommittee(id: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const db = getDb();
    await db.delete(schema.committees).where(eq(schema.committees.id, id));
    revalidatePath("/dashboard/admin");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to delete committee",
    };
  }
}

export async function setCommitteeOpen(
  id: string,
  isOpen: boolean,
): Promise<ActionResult> {
  try {
    await requireAdmin();
    const db = getDb();
    await db
      .update(schema.committees)
      .set({ isOpen, updatedAt: new Date() })
      .where(eq(schema.committees.id, id));
    revalidatePath("/dashboard/admin");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update status",
    };
  }
}
