import { asc, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import {
  buildIndependentRegistrationDetails,
  buildInvoiceFromPayment,
  buildSchoolLineItems,
  buildSchoolRegistrationDetails,
  type PaymentInvoiceModel,
} from "@/lib/emails/invoice-data";
import { isConference, type Conference } from "@/lib/conferences";
import { FEES } from "@/lib/registration-pricing";

export async function loadPaymentInvoiceModel(
  paymentId: string,
  options?: { stripeReceiptUrl?: string },
): Promise<PaymentInvoiceModel> {
  const db = getDb();
  const [payment] = await db
    .select()
    .from(schema.payments)
    .where(eq(schema.payments.id, paymentId))
    .limit(1);

  if (!payment) {
    throw new Error("Payment not found for invoice");
  }

  const metadata = (payment.metadata ?? {}) as Record<string, unknown>;
  const isSchool =
    metadata.checkoutType === "school" ||
    metadata.registrationType === "delegation_school_pay" ||
    Boolean(payment.schoolId && !payment.delegateId);

  let billToName = "SICMUN registrant";
  let billToEmail = "";
  let registrationDetails = buildInvoiceFromPayment({
    paymentId: payment.id,
    invoiceSequence: payment.invoiceNumber,
    amountCents: payment.amountCents,
    currency: payment.currency,
    status: payment.status,
    metadata,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    billToName,
    billToEmail: "",
  }).registrationDetails;
  let lineItemOverride = undefined as
    | ReturnType<typeof buildSchoolLineItems>
    | undefined;

  if (payment.delegateId) {
    const [delegate] = await db
      .select({
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        preferredName: schema.delegates.preferredName,
        email: schema.delegates.email,
        grade: schema.delegates.grade,
        schoolName: schema.delegates.schoolName,
        experienceLevel: schema.delegates.experienceLevel,
        conference: schema.delegates.conference,
      })
      .from(schema.delegates)
      .where(eq(schema.delegates.id, payment.delegateId))
      .limit(1);

    if (delegate?.email) {
      billToEmail = delegate.email;
      const first = delegate.preferredName || delegate.firstName;
      billToName = `${first} ${delegate.lastName}`.trim();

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
        .where(eq(schema.committeePreferences.delegateId, payment.delegateId))
        .orderBy(asc(schema.committeePreferences.rank));

      registrationDetails = buildIndependentRegistrationDetails({
        conference: delegate.conference,
        experienceLevel: delegate.experienceLevel,
        grade: delegate.grade,
        schoolName: delegate.schoolName,
        preferences,
      });
    }
  } else if (payment.schoolId) {
    const [school] = await db
      .select({
        name: schema.schools.name,
        contactEmail: schema.schools.contactEmail,
        conference: schema.schools.conference,
        sponsorId: schema.schools.sponsorId,
        registrationDetails: schema.schools.registrationDetails,
        maxDelegates: schema.schools.maxDelegates,
      })
      .from(schema.schools)
      .where(eq(schema.schools.id, payment.schoolId))
      .limit(1);

    if (school) {
      billToName = school.name;

      let sponsorEmail: string | null = null;
      if (school.sponsorId) {
        const [sponsorProfile] = await db
          .select({ email: schema.profiles.email })
          .from(schema.profiles)
          .where(eq(schema.profiles.id, school.sponsorId))
          .limit(1);
        sponsorEmail = sponsorProfile?.email?.trim() || null;
      }

      billToEmail = sponsorEmail || school.contactEmail?.trim() || "";

      const details = (school.registrationDetails ?? {}) as {
        sponsorsAttending?: number;
        sponsorsCoveredByOtherDelegation?: boolean;
        experience?: {
          beginner?: number;
          intermediate?: number;
          advanced?: number;
        };
      };

      const delegates = await db
        .select({
          experienceLevel: schema.delegates.experienceLevel,
          registrationStatus: schema.delegates.registrationStatus,
        })
        .from(schema.delegates)
        .where(eq(schema.delegates.schoolId, payment.schoolId));

      const metaIds = Array.isArray(metadata.unpaidDelegateIds)
        ? (metadata.unpaidDelegateIds as string[])
        : null;
      const studentCount =
        Number(metadata.studentCount ?? 0) ||
        metaIds?.length ||
        Number(school.maxDelegates ?? 0) ||
        delegates.filter((d) => d.registrationStatus !== "cancelled").length;
      const facultyCount = Number(
        metadata.sponsorsAttending ?? details.sponsorsAttending ?? 0,
      );
      const sponsorsCovered =
        Boolean(metadata.sponsorsCoveredByOtherDelegation) ||
        Boolean(details.sponsorsCoveredByOtherDelegation);
      const billedFaculty = sponsorsCovered ? 0 : facultyCount;
      const breakdown = {
        beginner: Number(details.experience?.beginner ?? 0),
        intermediate: Number(details.experience?.intermediate ?? 0),
        advanced: Number(details.experience?.advanced ?? 0),
      };
      if (
        breakdown.beginner === 0 &&
        breakdown.intermediate === 0 &&
        breakdown.advanced === 0
      ) {
        for (const d of delegates) {
          if (d.experienceLevel === "beginner") breakdown.beginner += 1;
          else if (d.experienceLevel === "intermediate")
            breakdown.intermediate += 1;
          else if (d.experienceLevel === "advanced") breakdown.advanced += 1;
        }
      }

      const conference: Conference = isConference(school.conference)
        ? school.conference
        : "high_school";

      const isAdditional =
        metadata.checkoutType === "school_additional_delegates";
      const additionalCount = Number(
        metadata.additionalDelegates ?? metadata.studentCount ?? 0,
      );

      registrationDetails = buildSchoolRegistrationDetails({
        conference,
        studentCount: isAdditional ? additionalCount : studentCount,
        facultyCount: isAdditional ? 0 : billedFaculty,
        experienceBreakdown: isAdditional
          ? {
              beginner: Number(metadata.experienceBeginner ?? 0),
              intermediate: Number(metadata.experienceIntermediate ?? 0),
              advanced: Number(metadata.experienceAdvanced ?? 0),
            }
          : breakdown,
        studentsLabel: isAdditional ? "Additional delegates" : "Students",
      });

      if (isSchool) {
        lineItemOverride = buildSchoolLineItems(
          studentCount,
          billedFaculty,
          Boolean(metadata.includedSchoolFee ?? true),
          {
            independentDelegateCents: Number(
              metadata.independentDelegateCents ?? FEES.independentDelegateCents,
            ),
            schoolDelegateCents: Number(
              metadata.schoolDelegateCents ?? FEES.schoolDelegateCents,
            ),
            facultyCents: Number(metadata.facultyCents ?? FEES.facultyCents),
            schoolFeeCents: Number(
              metadata.schoolFeeCents ?? FEES.schoolFeeCents,
            ),
          },
        );
      }
    }
  }

  return buildInvoiceFromPayment({
    paymentId: payment.id,
    invoiceSequence: payment.invoiceNumber,
    amountCents: payment.amountCents,
    currency: payment.currency,
    status: payment.status,
    metadata,
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
    billToName,
    billToEmail,
    stripeReceiptUrl: options?.stripeReceiptUrl,
    registrationDetails,
    lineItemOverride,
  });
}
