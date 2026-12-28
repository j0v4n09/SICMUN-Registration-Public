"use server";

import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireCurrentUser } from "@/lib/supabase/server";
import { consumeInviteToken } from "@/actions/invites";
import {
  asRegistrationConference,
  committeeAudiencesForConference,
  type Conference,
} from "@/lib/conferences";
import { getCurrentFees, getPricingWindowId, independentTotalCents } from "@/lib/registration-pricing";
import { upsertPendingCheckPayment } from "@/lib/payments/check-records";
import { sendPaymentInvoiceEmail } from "@/lib/emails/send-payment-invoice";
import { notifyAdmins } from "@/lib/emails/notify-admins";
import { AdminAlertEmail } from "@/emails";
import { paymentMethodFromMetadata } from "@/lib/payment-status";
import { displayInvoiceNumber } from "@/lib/emails/invoice-data";
import {
  delegationRegistrationSchema,
  independentRegistrationSchema,
  type DelegationRegistrationInput,
  type IndependentRegistrationInput,
} from "@/lib/validations/registration";

import type { ActionResult } from "@/lib/action-result";

export type CommitteeOption = {
  id: string;
  name: string;
  description: string | null;
  topic: string | null;
  capacity: number;
  difficulty: string;
  conference: string;
  language: string;
};

export type DelegateRegistrationSummary = {
  id: string;
  conference: Conference;
  registrationType: "independent" | "delegation_individual_pay";
  registrationStatus: "draft" | "pending_payment" | "active" | "cancelled";
  firstName: string;
  lastName: string;
  preferredName: string | null;
  preferredLanguage: "en" | "es";
  email: string;
  phone: string | null;
  schoolId: string | null;
  schoolName: string | null;
  country: string | null;
  grade: string | null;
  dietaryRestrictions: string | null;
  accessibilityNeeds: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  guardianEmail: string | null;
  experienceLevel: "beginner" | "intermediate" | "advanced" | null;
  mediaPolicyAcknowledgedAt: string | null;
  /** @deprecated Kept for older registrations that used authorize / do_not_authorize. */
  mediaAuthorization: "authorize" | "do_not_authorize" | null;
  policiesAcceptedAt: Date | null;
  preferences: Array<{
    committeeId: string;
    committeeName: string;
    rank: number;
  }>;
  assignment: {
    committeeId: string;
    committeeName: string;
    countryName: string | null;
  } | null;
  latestPayment: {
    id: string;
    invoiceNumber: string;
    status: "pending" | "paid" | "refunded" | "cancelled" | "failed";
    amountCents: number;
    currency: string;
    createdAt: Date;
    updatedAt: Date;
    method: "card" | "check";
  } | null;
  paymentMethod: "card" | "check" | null;
};

const requireUser = requireCurrentUser;

export async function getOpenCommittees(
  conference: Conference,
): Promise<ActionResult<CommitteeOption[]>> {
  try {
    await requireUser();
    const db = getDb();

    const audiences = committeeAudiencesForConference(
      asRegistrationConference(conference),
    );
    const committees = await db
      .select({
        id: schema.committees.id,
        name: schema.committees.name,
        description: schema.committees.description,
        topic: schema.committees.topic,
        capacity: schema.committees.capacity,
        difficulty: schema.committees.difficulty,
        conference: schema.committees.conference,
        language: schema.committees.language,
      })
      .from(schema.committees)
      .where(
        and(
          eq(schema.committees.isOpen, true),
          inArray(schema.committees.conference, audiences),
        ),
      )
      .orderBy(asc(schema.committees.sortOrder));

    return { success: true, data: committees };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load committees",
    };
  }
}

export async function getMyRegistration(): Promise<
  ActionResult<DelegateRegistrationSummary | null>
> {
  try {
    const user = await requireUser();
    const db = getDb();

    const [delegate] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.profileId, user.id))
      .limit(1);

    if (!delegate) {
      return { success: true, data: null };
    }

    const preferences = await db
      .select({
        committeeId: schema.committeePreferences.committeeId,
        committeeName: schema.committees.name,
        rank: schema.committeePreferences.rank,
      })
      .from(schema.committeePreferences)
      .innerJoin(
        schema.committees,
        eq(schema.committeePreferences.committeeId, schema.committees.id),
      )
      .where(eq(schema.committeePreferences.delegateId, delegate.id))
      .orderBy(asc(schema.committeePreferences.rank));

    const [assignmentRow] = await db
      .select({
        committeeId: schema.committeeAssignments.committeeId,
        committeeName: schema.committees.name,
        countryName: schema.committeeCountries.name,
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
      .where(eq(schema.committeeAssignments.delegateId, delegate.id))
      .limit(1);

    const extra = (delegate.extraDetails ?? {}) as {
      paymentMethod?: string;
      preferredLanguage?: string;
      mediaPolicyAcknowledgedAt?: string;
      mediaAuthorization?: "authorize" | "do_not_authorize";
    };

    const [payment] = await db
      .select({
        id: schema.payments.id,
        invoiceNumber: schema.payments.invoiceNumber,
        status: schema.payments.status,
        amountCents: schema.payments.amountCents,
        currency: schema.payments.currency,
        createdAt: schema.payments.createdAt,
        updatedAt: schema.payments.updatedAt,
        metadata: schema.payments.metadata,
        stripeCheckoutSessionId: schema.payments.stripeCheckoutSessionId,
      })
      .from(schema.payments)
      .where(eq(schema.payments.delegateId, delegate.id))
      .orderBy(desc(schema.payments.createdAt))
      .limit(1);

    return {
      success: true,
      data: {
        id: delegate.id,
        conference: delegate.conference,
        registrationType: delegate.registrationType as
          | "independent"
          | "delegation_individual_pay",
        registrationStatus: delegate.registrationStatus,
        firstName: delegate.firstName,
        lastName: delegate.lastName,
        preferredName: delegate.preferredName,
        preferredLanguage:
          extra.preferredLanguage === "es" ? "es" : "en",
        email: delegate.email,
        phone: delegate.phone,
        schoolId: delegate.schoolId,
        schoolName: delegate.schoolName,
        country: delegate.country,
        grade: delegate.grade,
        dietaryRestrictions: delegate.dietaryRestrictions,
        accessibilityNeeds: delegate.accessibilityNeeds,
        emergencyContactName: delegate.emergencyContactName,
        emergencyContactPhone: delegate.emergencyContactPhone,
        guardianName: delegate.guardianName,
        guardianPhone: delegate.guardianPhone,
        guardianEmail: delegate.guardianEmail,
        experienceLevel: delegate.experienceLevel,
        mediaPolicyAcknowledgedAt:
          typeof extra.mediaPolicyAcknowledgedAt === "string"
            ? extra.mediaPolicyAcknowledgedAt
            : null,
        mediaAuthorization:
          extra.mediaAuthorization === "authorize" ||
          extra.mediaAuthorization === "do_not_authorize"
            ? extra.mediaAuthorization
            : null,
        policiesAcceptedAt: delegate.policiesAcceptedAt,
        preferences,
        assignment: assignmentRow ?? null,
        paymentMethod:
          extra.paymentMethod === "check"
            ? "check"
            : payment
              ? paymentMethodFromMetadata(
                  payment.metadata,
                  payment.stripeCheckoutSessionId,
                )
              : null,
        latestPayment: payment
          ? {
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
            }
          : null,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load registration",
    };
  }
}

async function upsertDelegatePreferences(
  delegateId: string,
  preferences: Array<{ committeeId: string; rank: number }>,
) {
  const db = getDb();
  await db
    .delete(schema.committeePreferences)
    .where(eq(schema.committeePreferences.delegateId, delegateId));

  if (preferences.length === 0) return;

  await db.insert(schema.committeePreferences).values(
    preferences.map((pref) => ({
      delegateId,
      committeeId: pref.committeeId,
      rank: pref.rank,
    })),
  );
}

/** Used by sponsor roster saves. */
export async function saveDelegateCommitteePreferences(
  delegateId: string,
  preferences: Array<{ committeeId: string; rank: number }>,
) {
  await upsertDelegatePreferences(delegateId, preferences);
}

export async function saveIndependentRegistration(
  input: IndependentRegistrationInput,
): Promise<ActionResult<{ delegateId: string }>> {
  try {
    const user = await requireUser();
    const parsed = independentRegistrationSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid registration data",
      };
    }

    const data = parsed.data;
    const db = getDb();

    const [existing] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.profileId, user.id))
      .limit(1);

    if (existing?.registrationStatus === "active") {
      return {
        success: false,
        error: "Your registration is already active and cannot be edited",
      };
    }

    const delegateValues = {
      profileId: user.id,
      schoolId: null as string | null,
      conference: data.conference,
      registrationType: "independent" as const,
      registrationStatus: "pending_payment" as const,
      firstName: data.firstName,
      lastName: data.lastName,
      preferredName: data.preferredName || null,
      email: user.email!,
      phone: data.phone,
      schoolName: data.schoolName,
      country: data.country,
      grade: data.grade,
      dietaryRestrictions: data.dietaryRestrictions || null,
      accessibilityNeeds: data.accessibilityNeeds || null,
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
      guardianName: data.guardianName || null,
      guardianPhone: data.guardianPhone || null,
      guardianEmail: data.guardianEmail || null,
      experienceLevel: data.experienceLevel,
      policiesAcceptedAt: new Date(),
      extraDetails: {
        chaperoneCount: data.chaperoneCount,
        chaperones: data.chaperones,
        paymentMethod: data.paymentMethod,
        questionsConcerns: data.questionsConcerns || null,
        openToOnlineCommittees: data.openToOnlineCommittees,
        preferredLanguage: data.preferredLanguage,
        mediaPolicyAcknowledged: data.mediaPolicyAcknowledged === true,
        mediaPolicyAcknowledgedAt: new Date().toISOString(),
        ...(data.conference === "junior" && data.parentalConsent
          ? {
              parentalConsentAt: new Date().toISOString(),
              parentalConsentGuardianEmail: data.guardianEmail || null,
              parentalConsentGuardianName: data.guardianName || null,
            }
          : {}),
      },
      updatedAt: new Date(),
    };

    let delegateId: string;

    if (existing) {
      await db
        .update(schema.delegates)
        .set(delegateValues)
        .where(eq(schema.delegates.id, existing.id));
      delegateId = existing.id;
    } else {
      const [created] = await db
        .insert(schema.delegates)
        .values(delegateValues)
        .returning({ id: schema.delegates.id });

      if (!created) {
        return { success: false, error: "Failed to create registration" };
      }
      delegateId = created.id;
    }

    await upsertDelegatePreferences(delegateId, data.committeePreferences);

    if (data.paymentMethod === "check") {
      const chaperoneCount = Number(data.chaperoneCount ?? 0);
      const fees = getCurrentFees();
      const paymentId = await upsertPendingCheckPayment({
        delegateId,
        schoolId: null,
        amountCents: independentTotalCents(chaperoneCount, fees),
        metadata: {
          checkoutType: "independent",
          registrationType: "independent",
          conference: data.conference,
          chaperoneCount,
          pricingWindow: getPricingWindowId(),
          independentDelegateCents: fees.independentDelegateCents,
        },
      });

      if (paymentId) {
        try {
          await sendPaymentInvoiceEmail({
            paymentId,
            variant: "pending_check",
          });
        } catch (emailError) {
          console.error("Failed to send check invoice email:", emailError);
        }
      }
    }

    await db
      .update(schema.profiles)
      .set({
        firstName: data.firstName,
        lastName: data.lastName,
        preferredName: data.preferredName || null,
        phone: data.phone,
        updatedAt: new Date(),
      })
      .where(eq(schema.profiles.id, user.id));

    revalidatePath("/dashboard/delegate");
    revalidatePath("/register/independent");

    void notifyAdmins({
      subject: `New independent registration: ${data.firstName} ${data.lastName}`,
      html: AdminAlertEmail({
        heading: "New independent delegate registration",
        bodyHtml: `
          <p style="margin:0 0 12px;color:#64748B;font-size:15px;line-height:1.6;">
            <strong style="color:#0F172A;">${data.firstName} ${data.lastName}</strong> (${user.email}) registered for ${data.conference === "junior" ? "SICMUN Jr." : "SICMUN HS"}.
          </p>
          <p style="margin:0;color:#64748B;font-size:15px;line-height:1.6;">
            School: ${data.schoolName} · Grade: ${data.grade} · Payment: ${data.paymentMethod}
          </p>
        `,
      }),
    });

    return { success: true, data: { delegateId } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to save registration",
    };
  }
}

export async function saveDelegationRegistration(
  input: DelegationRegistrationInput,
): Promise<ActionResult<{ delegateId: string }>> {
  try {
    const user = await requireUser();
    const parsed = delegationRegistrationSchema.safeParse(input);

    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid registration data",
      };
    }

    const data = parsed.data;
    const db = getDb();

    const [existing] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.profileId, user.id))
      .limit(1);

    if (existing?.registrationStatus === "active") {
      return {
        success: false,
        error: "Your registration is already active and cannot be edited",
      };
    }

    let schoolId = existing?.schoolId ?? null;
    let schoolName = existing?.schoolName ?? null;
    let conference: Conference = existing?.conference ?? "high_school";

    const needsInvite =
      !existing ||
      existing.registrationType !== "delegation_individual_pay" ||
      !existing.schoolId;

    if (needsInvite) {
      const consumed = await consumeInviteToken({
        rawToken: data.inviteToken,
        profileId: user.id,
        email: user.email!,
      });

      if (!consumed.success) {
        return { success: false, error: consumed.error };
      }

      schoolId = consumed.data.schoolId;
      schoolName = consumed.data.schoolName;
      conference = consumed.data.conference;
    }

    const allowedGrades =
      conference === "junior" ? ["6", "7", "8"] : ["9", "10", "11", "12"];
    if (!allowedGrades.includes(data.grade)) {
      return {
        success: false,
        error: `Grade must be ${allowedGrades.join(", ")} for this conference`,
      };
    }

    const delegateValues = {
      profileId: user.id,
      schoolId,
      conference,
      registrationType: "delegation_individual_pay" as const,
      registrationStatus: "pending_payment" as const,
      firstName: data.firstName,
      lastName: data.lastName,
      preferredName: data.preferredName || null,
      email: user.email!,
      phone: data.phone,
      schoolName,
      country: data.country,
      grade: data.grade,
      dietaryRestrictions: data.dietaryRestrictions || null,
      accessibilityNeeds: data.accessibilityNeeds || null,
      emergencyContactName: data.emergencyContactName,
      emergencyContactPhone: data.emergencyContactPhone,
      guardianName: data.guardianName || null,
      guardianPhone: data.guardianPhone || null,
      guardianEmail: data.guardianEmail || null,
      experienceLevel: data.experienceLevel,
      policiesAcceptedAt: new Date(),
      extraDetails: {
        ...((existing?.extraDetails as Record<string, unknown> | null) ?? {}),
        preferredLanguage: data.preferredLanguage,
        mediaPolicyAcknowledged: data.mediaPolicyAcknowledged === true,
        mediaPolicyAcknowledgedAt: new Date().toISOString(),
      },
      updatedAt: new Date(),
    };

    let delegateId: string;

    if (existing) {
      await db
        .update(schema.delegates)
        .set(delegateValues)
        .where(eq(schema.delegates.id, existing.id));
      delegateId = existing.id;
    } else {
      const [created] = await db
        .insert(schema.delegates)
        .values(delegateValues)
        .returning({ id: schema.delegates.id });

      if (!created) {
        return { success: false, error: "Failed to create registration" };
      }
      delegateId = created.id;
    }

    await upsertDelegatePreferences(delegateId, data.committeePreferences);

    await db
      .update(schema.profiles)
      .set({
        firstName: data.firstName,
        lastName: data.lastName,
        preferredName: data.preferredName || null,
        phone: data.phone,
        role: "delegate",
        updatedAt: new Date(),
      })
      .where(eq(schema.profiles.id, user.id));

    revalidatePath("/dashboard/delegate");
    revalidatePath("/dashboard/sponsor");

    return { success: true, data: { delegateId } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to save registration",
    };
  }
}

export async function getRegistrationFeeCents(options: {
  conference: Conference;
  path: "independent" | "delegation";
}): Promise<number> {
  const fees = getCurrentFees();
  return options.path === "independent"
    ? fees.independentDelegateCents
    : fees.schoolDelegateCents;
}
