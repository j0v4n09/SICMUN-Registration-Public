import { and, eq, isNull, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { schoolDelegationTotalCents, getCurrentFees, getPricingWindowId } from "@/lib/registration-pricing";

type CheckPaymentTarget = {
  delegateId?: string | null;
  schoolId?: string | null;
  amountCents: number;
  metadata?: Record<string, unknown>;
};

function checkPendingFilter(
  delegateId: string | null,
  schoolId: string | null,
) {
  return and(
    eq(schema.payments.status, "pending"),
    sql`coalesce(${schema.payments.metadata}->>'paymentMethod', '') = 'check'`,
    delegateId
      ? eq(schema.payments.delegateId, delegateId)
      : isNull(schema.payments.delegateId),
    schoolId
      ? eq(schema.payments.schoolId, schoolId)
      : isNull(schema.payments.schoolId),
  );
}

export async function getPendingCheckPaymentId(input: {
  delegateId?: string | null;
  schoolId?: string | null;
}) {
  const db = getDb();
  const [row] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(
      checkPendingFilter(
        input.delegateId ?? null,
        input.schoolId ?? null,
      ),
    )
    .limit(1);
  return row?.id ?? null;
}

export async function upsertPendingCheckPayment(input: CheckPaymentTarget) {
  const db = getDb();
  const delegateId = input.delegateId ?? null;
  const schoolId = input.schoolId ?? null;
  const metadata = {
    ...(input.metadata ?? {}),
    paymentMethod: "check",
  };

  const [existing] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(checkPendingFilter(delegateId, schoolId))
    .limit(1);

  if (existing) {
    await db
      .update(schema.payments)
      .set({
        amountCents: input.amountCents,
        metadata,
        updatedAt: new Date(),
      })
      .where(eq(schema.payments.id, existing.id));
    return existing.id;
  }

  const [created] = await db
    .insert(schema.payments)
    .values({
      delegateId,
      schoolId,
      stripeCheckoutSessionId: null,
      amountCents: input.amountCents,
      currency: "usd",
      status: "pending",
      metadata,
    })
    .returning({ id: schema.payments.id });

  return created?.id ?? null;
}

export async function cancelPendingCheckPayments(input: {
  delegateId?: string | null;
  schoolId?: string | null;
}) {
  const db = getDb();
  await db
    .update(schema.payments)
    .set({
      status: "cancelled",
      updatedAt: new Date(),
    })
    .where(
      and(
        checkPendingFilter(input.delegateId ?? null, input.schoolId ?? null),
        sql`coalesce(${schema.payments.metadata}->>'checkoutType', '') <> 'school_additional_delegates'`,
      ),
    );
}

export async function syncSchoolPendingCheckPayment(schoolId: string) {
  const db = getDb();
  const [school] = await db
    .select({
      id: schema.schools.id,
      conference: schema.schools.conference,
      maxDelegates: schema.schools.maxDelegates,
      registrationDetails: schema.schools.registrationDetails,
    })
    .from(schema.schools)
    .where(eq(schema.schools.id, schoolId))
    .limit(1);

  if (!school) return;

  const details = (school.registrationDetails ?? {}) as {
    paymentMethod?: string;
    sponsorsAttending?: number;
    sponsorsCoveredByOtherDelegation?: boolean;
  };

  if (details.paymentMethod !== "check") {
    await cancelPendingCheckPayments({ schoolId, delegateId: null });
    return;
  }

  const [existingPaid] = await db
    .select({ id: schema.payments.id })
    .from(schema.payments)
    .where(
      and(
        eq(schema.payments.schoolId, schoolId),
        eq(schema.payments.status, "paid"),
      ),
    )
    .limit(1);

  if (existingPaid) {
    await cancelPendingCheckPayments({ schoolId, delegateId: null });
    return;
  }

  const delegateCount = Number(school.maxDelegates ?? 0);
  if (delegateCount < 1) {
    await cancelPendingCheckPayments({ schoolId, delegateId: null });
    return;
  }

  const includeSchoolFee = true;
  const sponsorsAttending = Number(details.sponsorsAttending ?? 0);
  const sponsorsCovered = Boolean(details.sponsorsCoveredByOtherDelegation);
  const fees = getCurrentFees();
  const pricingWindow = getPricingWindowId();

  await upsertPendingCheckPayment({
    schoolId,
    delegateId: null,
    amountCents: schoolDelegationTotalCents(delegateCount, sponsorsAttending, {
      includeSchoolFee,
      sponsorsCoveredByOtherDelegation: sponsorsCovered,
      fees,
    }),
    metadata: {
      checkoutType: "school",
      registrationType: "delegation_school_pay",
      conference: school.conference,
      studentCount: delegateCount,
      sponsorsAttending: sponsorsCovered ? 0 : sponsorsAttending,
      sponsorsCoveredByOtherDelegation: sponsorsCovered,
      pricingWindow,
      includedSchoolFee: includeSchoolFee,
      schoolFeeCents: fees.schoolFeeCents,
      schoolDelegateCents: fees.schoolDelegateCents,
      facultyCents: fees.facultyCents,
    },
  });
}
