"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireCurrentUser } from "@/lib/supabase/server";
import {
  createSchoolSchema,
  updateSchoolDelegationCountsSchema,
  type CreateSchoolInput,
  type UpdateSchoolDelegationCountsInput,
} from "@/lib/validations/registration";
import { conferenceLabel, type Conference } from "@/lib/conferences";
import { schoolDelegationTotalCents } from "@/lib/registration-pricing";
import { paymentMethodFromMetadata } from "@/lib/payment-status";
import { displayInvoiceNumber } from "@/lib/emails/invoice-data";
import {
  cleanSponsorContacts,
  formatSponsorContactLine,
  normalizeSponsorContacts,
} from "@/lib/sponsor-contacts";
import {
  AdminAlertEmail,
  SchoolRegistrationConfirmationEmail,
} from "@/emails";
import { notifyAdmins } from "@/lib/emails/notify-admins";
import {
  cancelPendingCheckPayments,
  getPendingCheckPaymentId,
  syncSchoolPendingCheckPayment,
} from "@/lib/payments/check-records";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";
import { getAppOrigin } from "@/lib/app-url";
import { EMAIL_FROM, getResend } from "@/lib/resend";
import { formatCurrency } from "@/lib/utils";
import type { ActionResult } from "@/lib/action-result";

function formatDbError(error: unknown, fallback: string): string {
  if (!(error instanceof Error)) return fallback;

  const cause =
    error.cause instanceof Error
      ? error.cause.message
      : typeof error.cause === "string"
        ? error.cause
        : null;

  if (cause) {
    if (/connection slots|too many connections/i.test(cause)) {
      return "Database is out of connections. Restart the Next.js dev server and try again.";
    }
    if (/column .* does not exist/i.test(cause)) {
      return `Database schema is missing a column (${cause}). Run supabase/migrations/006_ensure_school_columns.sql in the Supabase SQL editor.`;
    }
    if (/invalid input value for enum/i.test(cause)) {
      return `Database enum is out of date (${cause}). Run supabase/migrations/006_ensure_school_columns.sql in the Supabase SQL editor.`;
    }
    return `${error.message} — ${cause}`;
  }

  if (/connection slots|too many connections/i.test(error.message)) {
    return "Database is out of connections. Restart the Next.js dev server and try again.";
  }

  return error.message || fallback;
}

export type SponsorSchoolSummary = {
  id: string;
  name: string;
  conference: Conference;
  conferenceLabel: string;
  city: string | null;
  state: string | null;
  country: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  maxDelegates: number | null;
  delegateCount: number;
  paidCount: number;
  pendingCount: number;
  activeInviteCount: number;
};

const requireUser = requireCurrentUser;

export async function createSchoolDelegation(
  input: CreateSchoolInput,
): Promise<ActionResult<{ schoolId: string }>> {
  try {
    const user = await requireUser();
    const parsed = createSchoolSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid school details",
      };
    }

    const data = parsed.data;
    const db = getDb();

    const [existingForConference] = await db
      .select({ id: schema.schools.id })
      .from(schema.schools)
      .where(
        and(
          eq(schema.schools.sponsorId, user.id),
          eq(schema.schools.conference, data.conference),
        ),
      )
      .limit(1);

    if (existingForConference) {
      return {
        success: false,
        error: `You already have a ${conferenceLabel(data.conference)} delegation`,
      };
    }

    const [school] = await db
      .insert(schema.schools)
      .values({
        name: data.name,
        conference: data.conference,
        address: data.address,
        city: data.city,
        state: data.state,
        country: data.country,
        zipCode: data.zipCode || null,
        contactEmail:
          data.contactEmail?.trim() || data.advisors[0]?.email?.trim() || null,
        contactPhone:
          data.contactPhone?.trim() || data.advisors[0]?.phone?.trim() || null,
        maxDelegates: data.maxDelegates,
        registrationType: "delegation_school_pay",
        sponsorId: user.id,
        registrationDetails: {
          advisors: data.advisors,
          advisorNames: data.advisors
            .map((a) => (a.name ?? "").trim())
            .filter(Boolean)
            .join(", "),
          studentRepName: data.studentRepName || null,
          studentRepEmail: data.studentRepEmail || null,
          paymentMethod: data.paymentMethod,
          sponsorsAttending: data.sponsorsAttending,
          additionalChaperonesAttending: data.sponsorsAttending,
          sponsorsCoveredByOtherDelegation:
            data.sponsorsCoveredByOtherDelegation,
          sponsorNames: data.sponsorsCoveredByOtherDelegation
            ? []
            : cleanSponsorContacts(data.sponsorNames),
          sponsorContacts: data.sponsorsCoveredByOtherDelegation
            ? null
            : cleanSponsorContacts(data.sponsorNames)
                .map(formatSponsorContactLine)
                .join("\n"),
          additionalChaperoneContacts: data.sponsorsCoveredByOtherDelegation
            ? null
            : cleanSponsorContacts(data.sponsorNames)
                .map(formatSponsorContactLine)
                .join("\n"),
          preferredLanguage: data.preferredLanguage,
          openToOnlineCommittees: data.openToOnlineCommittees,
          mediaPolicyAcknowledged: data.mediaPolicyAcknowledged === true,
          mediaPolicyAcknowledgedAt: new Date().toISOString(),
          dietary: {
            none: data.dietaryNone,
            vegetarian: data.dietaryVegetarian,
            vegan: data.dietaryVegan,
            other: data.dietaryOther,
            otherSpecify: data.dietaryOtherSpecify || null,
          },
          experience: {
            beginner: data.experienceBeginner,
            intermediate: data.experienceIntermediate,
            advanced: data.experienceAdvanced,
          },
          questionsConcerns: data.questionsConcerns || null,
          estimatedTotalCents: schoolDelegationTotalCents(
            data.maxDelegates,
            data.sponsorsAttending,
            {
              sponsorsCoveredByOtherDelegation:
                data.sponsorsCoveredByOtherDelegation,
            },
          ),
        },
      })
      .returning({ id: schema.schools.id });

    if (!school) {
      return { success: false, error: "Failed to create school" };
    }

    await db.insert(schema.sponsors).values({
      profileId: user.id,
      schoolId: school.id,
    });

    await db
      .update(schema.profiles)
      .set({
        role: "sponsor",
        updatedAt: new Date(),
      })
      .where(eq(schema.profiles.id, user.id));

    revalidatePath("/dashboard/sponsor");
    revalidatePath("/register/school");

    const accountEmail = user.email;
    const advisorName = data.advisors[0]?.name?.trim() || undefined;
    const estimatedTotal = formatCurrency(
      schoolDelegationTotalCents(data.maxDelegates, data.sponsorsAttending, {
        sponsorsCoveredByOtherDelegation: data.sponsorsCoveredByOtherDelegation,
      }),
    );
    const dashboardUrl = `${getAppOrigin()}/dashboard/sponsor?school=${school.id}`;

    if (accountEmail) {
      try {
        const resend = getResend();
        await resend.emails.send({
          from: EMAIL_FROM,
          to: accountEmail,
          subject: `SICMUN IX registration received — ${data.name}`,
          html: SchoolRegistrationConfirmationEmail({
            schoolName: data.name,
            conferenceName: conferenceLabel(data.conference),
            advisorName,
            delegateCount: data.maxDelegates,
            sponsorCount: data.sponsorsCoveredByOtherDelegation
              ? 0
              : data.sponsorsAttending,
            estimatedTotal,
            paymentMethod: data.paymentMethod,
            dashboardUrl,
          }),
        });
      } catch (emailError) {
        console.error(
          "Failed to send school registration confirmation:",
          emailError,
        );
      }
    }

    if (data.paymentMethod === "check") {
      await syncSchoolPendingCheckPayment(school.id);
      const paymentId = await getPendingCheckPaymentId({
        schoolId: school.id,
        delegateId: null,
      });
      if (paymentId) {
        try {
          await sendPaymentInvoiceEmail({
            paymentId,
            variant: "pending_check",
          });
        } catch (emailError) {
          console.error(
            "Failed to send school check invoice on registration:",
            emailError,
          );
        }
      }
    }

    void notifyAdmins({
      subject: `New school delegation: ${data.name}`,
      html: AdminAlertEmail({
        heading: "New school delegation registered",
        bodyHtml: `
          <p style="margin:0 0 12px;color:#64748B;font-size:15px;line-height:1.6;">
            <strong style="color:#0F172A;">${data.name}</strong> (${conferenceLabel(data.conference)}) was created by ${user.email}.
          </p>
          <p style="margin:0;color:#64748B;font-size:15px;line-height:1.6;">
            Contact: ${data.contactEmail?.trim() || data.advisors[0]?.email?.trim() || user.email} · Max delegates: ${data.maxDelegates} · Payment: ${data.paymentMethod}
          </p>
        `,
      }),
    });

    return { success: true, data: { schoolId: school.id } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create school",
    };
  }
}

export async function listRegisteredSchoolNames(): Promise<
  ActionResult<string[]>
> {
  try {
    const db = getDb();
    const rows = await db
      .selectDistinct({ name: schema.schools.name })
      .from(schema.schools)
      .orderBy(asc(schema.schools.name));

    const names = rows
      .map((row) => row.name.trim())
      .filter(Boolean);

    return { success: true, data: [...new Set(names)] };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load school list",
    };
  }
}

export async function getSponsorSchools(): Promise<
  ActionResult<SponsorSchoolSummary[]>
> {
  try {
    const user = await requireUser();
    const db = getDb();

    const schools = await db
      .select()
      .from(schema.schools)
      .where(eq(schema.schools.sponsorId, user.id));

    const summaries: SponsorSchoolSummary[] = [];

    for (const school of schools) {
      const delegates = await db
        .select({
          id: schema.delegates.id,
          registrationStatus: schema.delegates.registrationStatus,
        })
        .from(schema.delegates)
        .where(eq(schema.delegates.schoolId, school.id));

      const invites = await db
        .select({
          id: schema.inviteTokens.id,
          status: schema.inviteTokens.status,
          expiresAt: schema.inviteTokens.expiresAt,
        })
        .from(schema.inviteTokens)
        .where(eq(schema.inviteTokens.schoolId, school.id));

      const now = new Date();
      const paidCount = delegates.filter(
        (d) => d.registrationStatus === "active",
      ).length;
      const pendingCount = delegates.filter(
        (d) => d.registrationStatus === "pending_payment",
      ).length;
      const activeInviteCount = invites.filter(
        (invite) =>
          invite.status === "active" && new Date(invite.expiresAt) > now,
      ).length;

      summaries.push({
        id: school.id,
        name: school.name,
        conference: school.conference,
        conferenceLabel: conferenceLabel(school.conference),
        city: school.city,
        state: school.state,
        country: school.country,
        contactEmail: school.contactEmail,
        contactPhone: school.contactPhone,
        maxDelegates: school.maxDelegates,
        delegateCount: delegates.length,
        paidCount,
        pendingCount,
        activeInviteCount,
      });
    }

    return { success: true, data: summaries };
  } catch (error) {
    return {
      success: false,
      error: formatDbError(error, "Failed to load school data"),
    };
  }
}

export async function getSponsorSchoolDetail(
  schoolId: string,
): Promise<
  ActionResult<{
    school: SponsorSchoolSummary;
    delegates: Array<{
      id: string;
      firstName: string;
      lastName: string;
      email: string;
      phone: string | null;
      grade: string | null;
      registrationStatus: string;
      paymentStatus: string | null;
      experienceLevel: string | null;
      dietaryRestrictions: string | null;
      emergencyContactName: string | null;
      emergencyContactPhone: string | null;
      committeePreferences: Array<{
        committeeId: string;
        committeeName: string;
        rank: number;
      }>;
    }>;
    invites: Array<{
      id: string;
      assignedEmail: string | null;
      status: string;
      expiresAt: Date;
      usedAt: Date | null;
      createdAt: Date;
    }>;
    sponsorsAttending: number;
    sponsorsCoveredByOtherDelegation: boolean;
    sponsorNames: Array<{ name: string; email: string; phone: string }>;
    preferredLanguage: "en" | "es";
    paymentMethod: string | null;
    hasPaidDelegation: boolean;
    latestPayment: {
      id: string;
      invoiceNumber: string;
      status: string;
      amountCents: number;
      currency: string;
      createdAt: Date;
      updatedAt: Date;
      method: "card" | "check";
    } | null;
    experienceBreakdown: {
      beginner: number;
      intermediate: number;
      advanced: number;
    };
  }>
> {
  try {
    const user = await requireUser();
    const db = getDb();

    const [school] = await db
      .select()
      .from(schema.schools)
      .where(
        and(
          eq(schema.schools.id, schoolId),
          eq(schema.schools.sponsorId, user.id),
        ),
      )
      .limit(1);

    if (!school) {
      return { success: false, error: "School not found" };
    }

    const schoolsResult = await getSponsorSchools();
    if (!schoolsResult.success) {
      return { success: false, error: schoolsResult.error };
    }

    const summary = schoolsResult.data.find((item) => item.id === schoolId);
    if (!summary) {
      return { success: false, error: "School summary not found" };
    }

    const delegates = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        email: schema.delegates.email,
        phone: schema.delegates.phone,
        grade: schema.delegates.grade,
        registrationStatus: schema.delegates.registrationStatus,
        experienceLevel: schema.delegates.experienceLevel,
        dietaryRestrictions: schema.delegates.dietaryRestrictions,
        emergencyContactName: schema.delegates.emergencyContactName,
        emergencyContactPhone: schema.delegates.emergencyContactPhone,
      })
      .from(schema.delegates)
      .where(eq(schema.delegates.schoolId, schoolId));

    const delegateIds = delegates.map((delegate) => delegate.id);
    const prefsByDelegate = new Map<
      string,
      Array<{ committeeId: string; committeeName: string; rank: number }>
    >();

    if (delegateIds.length > 0) {
      const preferenceRows = await db
        .select({
          delegateId: schema.committeePreferences.delegateId,
          committeeId: schema.committeePreferences.committeeId,
          committeeName: schema.committees.name,
          rank: schema.committeePreferences.rank,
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
        list.push({
          committeeId: row.committeeId,
          committeeName: row.committeeName,
          rank: row.rank,
        });
        prefsByDelegate.set(row.delegateId, list);
      }
    }

    const payments = await db
      .select({
        id: schema.payments.id,
        invoiceNumber: schema.payments.invoiceNumber,
        delegateId: schema.payments.delegateId,
        schoolId: schema.payments.schoolId,
        status: schema.payments.status,
        amountCents: schema.payments.amountCents,
        currency: schema.payments.currency,
        createdAt: schema.payments.createdAt,
        updatedAt: schema.payments.updatedAt,
        metadata: schema.payments.metadata,
        stripeCheckoutSessionId: schema.payments.stripeCheckoutSessionId,
      })
      .from(schema.payments)
      .where(eq(schema.payments.schoolId, schoolId))
      .orderBy(desc(schema.payments.createdAt));

    const paymentByDelegate = new Map<string, string>();
    let schoolPaymentStatus: string | null = null;
    let hasPaidDelegation = false;
    let latestPayment: {
      id: string;
      invoiceNumber: string;
      status: string;
      amountCents: number;
      currency: string;
      createdAt: Date;
      updatedAt: Date;
      method: "card" | "check";
    } | null = null;

    for (const payment of payments) {
      if (!latestPayment) {
        latestPayment = {
          id: payment.id,
          invoiceNumber: displayInvoiceNumber(
            payment.invoiceNumber,
            payment.id,
          ),
          status: payment.status,
          amountCents: payment.amountCents,
          currency: payment.currency,
          createdAt: payment.createdAt,
          updatedAt: payment.updatedAt,
          method: paymentMethodFromMetadata(
            payment.metadata,
            payment.stripeCheckoutSessionId,
          ),
        };
      }
      if (payment.delegateId) {
        if (!paymentByDelegate.has(payment.delegateId)) {
          paymentByDelegate.set(payment.delegateId, payment.status);
        }
      } else if (
        !schoolPaymentStatus ||
        payment.status === "paid" ||
        schoolPaymentStatus !== "paid"
      ) {
        schoolPaymentStatus = payment.status;
        if (payment.status === "paid") {
          const checkoutType = (payment.metadata as { checkoutType?: string } | null)
            ?.checkoutType;
          if (checkoutType !== "school_additional_delegates") {
            hasPaidDelegation = true;
          }
        }
      }
    }

    const details = (school.registrationDetails ?? {}) as {
      sponsorsAttending?: number;
      paymentMethod?: string;
      sponsorsCoveredByOtherDelegation?: boolean;
      sponsorNames?: string[];
      preferredLanguage?: string;
      experience?: {
        beginner?: number;
        intermediate?: number;
        advanced?: number;
      };
    };

    const experienceBreakdown = {
      beginner: Number(details.experience?.beginner ?? 0),
      intermediate: Number(details.experience?.intermediate ?? 0),
      advanced: Number(details.experience?.advanced ?? 0),
    };
    if (
      experienceBreakdown.beginner === 0 &&
      experienceBreakdown.intermediate === 0 &&
      experienceBreakdown.advanced === 0
    ) {
      for (const delegate of delegates) {
        if (delegate.experienceLevel === "beginner")
          experienceBreakdown.beginner += 1;
        else if (delegate.experienceLevel === "intermediate")
          experienceBreakdown.intermediate += 1;
        else if (delegate.experienceLevel === "advanced")
          experienceBreakdown.advanced += 1;
      }
    }

    const invites = await db
      .select({
        id: schema.inviteTokens.id,
        assignedEmail: schema.inviteTokens.assignedEmail,
        status: schema.inviteTokens.status,
        expiresAt: schema.inviteTokens.expiresAt,
        usedAt: schema.inviteTokens.usedAt,
        createdAt: schema.inviteTokens.createdAt,
      })
      .from(schema.inviteTokens)
      .where(eq(schema.inviteTokens.schoolId, schoolId));

    return {
      success: true,
      data: {
        school: summary,
        delegates: delegates.map((delegate) => ({
          ...delegate,
          paymentStatus:
            paymentByDelegate.get(delegate.id) ??
            (delegate.registrationStatus === "active"
              ? "paid"
              : schoolPaymentStatus),
          committeePreferences: prefsByDelegate.get(delegate.id) ?? [],
        })),
        invites,
        sponsorsAttending: Number(details.sponsorsAttending ?? 0),
        sponsorsCoveredByOtherDelegation: Boolean(
          details.sponsorsCoveredByOtherDelegation,
        ),
        sponsorNames: normalizeSponsorContacts(details.sponsorNames),
        preferredLanguage:
          details.preferredLanguage === "es" ? "es" : "en",
        paymentMethod: details.paymentMethod ?? null,
        hasPaidDelegation,
        latestPayment,
        experienceBreakdown,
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

/**
 * Update delegate/sponsor counts and experience mix before payment.
 * Locked once the school payment is marked paid.
 */
export async function updateSchoolDelegationCounts(
  input: UpdateSchoolDelegationCountsInput,
): Promise<ActionResult<null>> {
  try {
    const user = await requireUser();
    const parsed = updateSchoolDelegationCountsSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid delegation details",
      };
    }

    const data = parsed.data;
    const db = getDb();

    const [school] = await db
      .select({
        id: schema.schools.id,
        registrationDetails: schema.schools.registrationDetails,
      })
      .from(schema.schools)
      .where(
        and(
          eq(schema.schools.id, data.schoolId),
          eq(schema.schools.sponsorId, user.id),
        ),
      )
      .limit(1);

    if (!school) {
      return { success: false, error: "School not found" };
    }

    const [existingPaid] = await db
      .select({ id: schema.payments.id })
      .from(schema.payments)
      .where(
        and(
          eq(schema.payments.schoolId, data.schoolId),
          eq(schema.payments.status, "paid"),
        ),
      )
      .limit(1);

    if (existingPaid) {
      return {
        success: false,
        error: "This delegation is already paid and cannot be edited",
      };
    }

    const previous = (school.registrationDetails ?? {}) as Record<
      string,
      unknown
    >;

    await db
      .update(schema.schools)
      .set({
        maxDelegates: data.maxDelegates,
        registrationDetails: {
          ...previous,
          sponsorsAttending: data.sponsorsAttending,
          additionalChaperonesAttending: data.sponsorsAttending,
          sponsorsCoveredByOtherDelegation:
            data.sponsorsCoveredByOtherDelegation,
          sponsorNames: data.sponsorsCoveredByOtherDelegation
            ? []
            : cleanSponsorContacts(data.sponsorNames),
          sponsorContacts: data.sponsorsCoveredByOtherDelegation
            ? null
            : cleanSponsorContacts(data.sponsorNames)
                .map(formatSponsorContactLine)
                .join("\n"),
          additionalChaperoneContacts: data.sponsorsCoveredByOtherDelegation
            ? null
            : cleanSponsorContacts(data.sponsorNames)
                .map(formatSponsorContactLine)
                .join("\n"),
          experience: {
            beginner: data.experienceBeginner,
            intermediate: data.experienceIntermediate,
            advanced: data.experienceAdvanced,
          },
          estimatedTotalCents: schoolDelegationTotalCents(
            data.maxDelegates,
            data.sponsorsAttending,
            {
              sponsorsCoveredByOtherDelegation:
                data.sponsorsCoveredByOtherDelegation,
            },
          ),
        },
        updatedAt: new Date(),
      })
      .where(eq(schema.schools.id, data.schoolId));

    const paymentMethod =
      typeof previous.paymentMethod === "string"
        ? previous.paymentMethod
        : null;

    if (paymentMethod === "check") {
      await syncSchoolPendingCheckPayment(data.schoolId);
    } else {
      await cancelPendingCheckPayments({
        schoolId: data.schoolId,
        delegateId: null,
      });
    }

    revalidatePath("/dashboard/sponsor");

    return { success: true, data: null };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update delegation counts",
    };
  }
}

/** Store one contact name per attending sponsor, including after payment. */
export async function saveSponsorContactNames(input: {
  schoolId: string;
  sponsorNames: Array<{ name: string; email?: string; phone?: string }>;
}): Promise<ActionResult<null>> {
  try {
    const user = await requireUser();
    const db = getDb();

    const [school] = await db
      .select({
        id: schema.schools.id,
        registrationDetails: schema.schools.registrationDetails,
      })
      .from(schema.schools)
      .where(
        and(
          eq(schema.schools.id, input.schoolId),
          eq(schema.schools.sponsorId, user.id),
        ),
      )
      .limit(1);

    if (!school) {
      return { success: false, error: "School not found" };
    }

    const previous = (school.registrationDetails ?? {}) as {
      sponsorsAttending?: number;
      sponsorsCoveredByOtherDelegation?: boolean;
    };
    const covered = Boolean(previous.sponsorsCoveredByOtherDelegation);
    const required = covered ? 0 : Number(previous.sponsorsAttending ?? 0);
    const names = cleanSponsorContacts(input.sponsorNames);
    const incomplete =
      names.length !== required ||
      names.some(
        (sponsor) =>
          !sponsor.name ||
          !z.string().email().safeParse(sponsor.email).success ||
          sponsor.phone.length < 7 ||
          !/^[\d\s+\-().]+$/.test(sponsor.phone),
      );

    if (incomplete) {
      return {
        success: false,
        error: "Enter a name, email, and phone for each attending sponsor",
      };
    }

    await db
      .update(schema.schools)
      .set({
        registrationDetails: {
          ...(school.registrationDetails ?? {}),
          sponsorNames: names,
          sponsorContacts: names.map(formatSponsorContactLine).join("\n") || null,
          additionalChaperoneContacts:
            names.map(formatSponsorContactLine).join("\n") || null,
        },
        updatedAt: new Date(),
      })
      .where(eq(schema.schools.id, input.schoolId));

    revalidatePath("/dashboard/sponsor");
    revalidatePath(`/dashboard/admin/schools/${input.schoolId}`);

    return { success: true, data: null };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to save sponsor names",
    };
  }
}

/** Records how a sponsor intends to pay, chosen at checkout time. */
export async function setSchoolPaymentMethod(
  schoolId: string,
  paymentMethod: "card" | "check",
): Promise<ActionResult<null>> {
  try {
    const user = await requireUser();
    const db = getDb();

    const [school] = await db
      .select({
        id: schema.schools.id,
        registrationDetails: schema.schools.registrationDetails,
      })
      .from(schema.schools)
      .where(
        and(
          eq(schema.schools.id, schoolId),
          eq(schema.schools.sponsorId, user.id),
        ),
      )
      .limit(1);

    if (!school) {
      return { success: false, error: "School not found" };
    }

    await db
      .update(schema.schools)
      .set({
        registrationDetails: {
          ...(school.registrationDetails ?? {}),
          paymentMethod,
        },
        updatedAt: new Date(),
      })
      .where(eq(schema.schools.id, schoolId));

    if (paymentMethod === "check") {
      await syncSchoolPendingCheckPayment(schoolId);
      const paymentId = await getPendingCheckPaymentId({
        schoolId,
        delegateId: null,
      });
      if (paymentId) {
        try {
          await sendPaymentInvoiceEmail({
            paymentId,
            variant: "pending_check",
          });
        } catch (emailError) {
          console.error("Failed to send school check invoice email:", emailError);
        }
      }
    } else {
      await cancelPendingCheckPayments({ schoolId, delegateId: null });
    }

    revalidatePath("/dashboard/sponsor");

    return { success: true, data: null };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to save payment method",
    };
  }
}
