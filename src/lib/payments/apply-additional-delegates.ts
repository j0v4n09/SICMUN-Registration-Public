import { eq } from "drizzle-orm";
import { getDb, schema } from "@/db";

/**
 * After an additional-delegate payment is paid, increase the school's seat
 * count and experience mix. Safe to call more than once.
 */
export async function applyAdditionalDelegateSeats(paymentId: string) {
  const db = getDb();
  const [payment] = await db
    .select({
      id: schema.payments.id,
      schoolId: schema.payments.schoolId,
      status: schema.payments.status,
      metadata: schema.payments.metadata,
    })
    .from(schema.payments)
    .where(eq(schema.payments.id, paymentId))
    .limit(1);

  if (!payment?.schoolId || payment.status !== "paid") return;

  const meta = (payment.metadata ?? {}) as Record<string, unknown>;
  if (meta.checkoutType !== "school_additional_delegates") return;
  if (meta.seatsApplied === true) return;

  const additional = Number(meta.additionalDelegates ?? meta.studentCount ?? 0);
  if (!Number.isFinite(additional) || additional < 1) return;

  const added = {
    beginner: Number(meta.experienceBeginner ?? 0),
    intermediate: Number(meta.experienceIntermediate ?? 0),
    advanced: Number(meta.experienceAdvanced ?? 0),
  };

  const [school] = await db
    .select({
      id: schema.schools.id,
      maxDelegates: schema.schools.maxDelegates,
      registrationDetails: schema.schools.registrationDetails,
    })
    .from(schema.schools)
    .where(eq(schema.schools.id, payment.schoolId))
    .limit(1);

  if (!school) return;

  const details = (school.registrationDetails ?? {}) as Record<string, unknown>;
  const experience = (details.experience ?? {}) as {
    beginner?: number;
    intermediate?: number;
    advanced?: number;
  };

  await db
    .update(schema.schools)
    .set({
      maxDelegates: Number(school.maxDelegates ?? 0) + additional,
      registrationDetails: {
        ...details,
        experience: {
          beginner: Number(experience.beginner ?? 0) + added.beginner,
          intermediate: Number(experience.intermediate ?? 0) + added.intermediate,
          advanced: Number(experience.advanced ?? 0) + added.advanced,
        },
      },
      updatedAt: new Date(),
    })
    .where(eq(schema.schools.id, school.id));

  await db
    .update(schema.payments)
    .set({
      metadata: { ...meta, seatsApplied: true },
      updatedAt: new Date(),
    })
    .where(eq(schema.payments.id, payment.id));
}
