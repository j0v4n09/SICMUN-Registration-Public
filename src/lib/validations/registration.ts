import { z } from "zod";
import {
  gradesForConference,
  registrationConferenceValues,
  type RegistrationConference,
} from "@/lib/conferences";

export const experienceLevelSchema = z.enum([
  "beginner",
  "intermediate",
  "advanced",
]);

export const conferenceSchema = z.enum(registrationConferenceValues);

export const preferredLanguageSchema = z.enum(["en", "es"]);

const sponsorNameSchema = z.object({
  name: z.string().max(120),
  email: z.string().max(200).optional().or(z.literal("")),
  phone: z.string().max(30).optional().or(z.literal("")),
});

function requireSponsorContactNames(
  data: {
    sponsorsCoveredByOtherDelegation: boolean;
    sponsorsAttending: number;
    sponsorNames: Array<{ name: string; email?: string; phone?: string }>;
  },
  ctx: z.RefinementCtx,
) {
  if (data.sponsorsCoveredByOtherDelegation) return;

  if (data.sponsorNames.length !== data.sponsorsAttending) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["sponsorNames"],
      message: "Enter contact details for each attending sponsor",
    });
    return;
  }

  data.sponsorNames.forEach((sponsor, index) => {
    if (!sponsor.name.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsorNames", index, "name"],
        message: "Sponsor contact name is required",
      });
    }
    const email = sponsor.email?.trim() ?? "";
    if (!z.string().email().safeParse(email).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsorNames", index, "email"],
        message: "Enter a valid sponsor email",
      });
    }
    const phone = sponsor.phone?.trim() ?? "";
    if (phone.length < 7 || !/^[\d\s+\-().]+$/.test(phone)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsorNames", index, "phone"],
        message: "Enter a valid sponsor phone",
      });
    }
  });
}

export const personalInfoSchema = z.object({
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  preferredName: z.string().max(100).optional().or(z.literal("")),
  preferredLanguage: preferredLanguageSchema,
  phone: z
    .string()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[\d\s+\-().]+$/, "Enter a valid phone number"),
  schoolName: z.string().min(1, "School is required").max(200),
  country: z.string().min(1, "Country is required").max(100),
  grade: z.string().min(1, "Grade is required").max(50),
});

export const emergencyInfoSchema = z.object({
  dietaryRestrictions: z.string().max(500).optional().or(z.literal("")),
  accessibilityNeeds: z.string().max(500).optional().or(z.literal("")),
  emergencyContactName: z
    .string()
    .min(1, "Emergency contact name is required")
    .max(100),
  emergencyContactPhone: z
    .string()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[\d\s+\-().]+$/, "Enter a valid phone number"),
  guardianName: z.string().max(100).optional().or(z.literal("")),
  guardianPhone: z
    .string()
    .max(30)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^[\d\s+\-().]+$/.test(val),
      "Enter a valid phone number",
    ),
  guardianEmail: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "Enter a valid email",
    ),
});

export const experiencePreferencesSchema = z.object({
  experienceLevel: experienceLevelSchema,
  openToOnlineCommittees: z.boolean().default(false),
  /** Optional — spots are not guaranteed even if ranked. */
  committeePreferences: z
    .array(
      z.object({
        committeeId: z.string().uuid(),
        rank: z.number().int().min(1).max(10),
      }),
    )
    .max(5, "Rank up to 5 committees")
    .default([]),
});

/** School roster / delegation path: experience only (no committee ranking). */
export const schoolDelegateExperienceSchema = z.object({
  experienceLevel: experienceLevelSchema,
  openToOnlineCommittees: z.boolean().default(false),
});

export const policiesSchema = z.object({
  policiesAccepted: z.boolean().refine((value) => value === true, {
    message: "You must accept the conference policies",
  }),
  /** Required acknowledgment of the image/voice policy (wording differs by path). */
  mediaPolicyAcknowledged: z.boolean().optional(),
});

function requireMediaPolicyAcknowledged(
  data: { mediaPolicyAcknowledged?: boolean },
  ctx: z.RefinementCtx,
) {
  if (data.mediaPolicyAcknowledged !== true) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["mediaPolicyAcknowledged"],
      message: "Please acknowledge the image and voice policy to continue",
    });
  }
}

const chaperoneSchema = z.object({
  name: z.string().min(1, "Chaperone name is required").max(120),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[\d\s+\-().]+$/, "Enter a valid phone number"),
});

const advisorSchema = z.object({
  name: z.string().max(120).optional().or(z.literal("")),
  email: z
    .string()
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || z.string().email().safeParse(val).success,
      "Enter a valid email",
    ),
  phone: z
    .string()
    .max(30)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^[\d\s+\-().]+$/.test(val),
      "Enter a valid phone number",
    ),
});

export const independentRegistrationSchema = personalInfoSchema
  .merge(emergencyInfoSchema)
  .merge(experiencePreferencesSchema)
  .merge(policiesSchema)
  .extend({
    conference: conferenceSchema,
    /** Flat $120 includes one chaperone. */
    chaperoneCount: z.coerce.number().int().min(0).max(1).default(0),
    chaperones: z.array(chaperoneSchema).max(1).default([]),
    paymentMethod: z.enum(["card", "check"]).default("card"),
    questionsConcerns: z.string().max(1000).optional().or(z.literal("")),
    /** Required for middle-school independents (COPPA proxy). */
    parentalConsent: z.boolean().optional().default(false),
  })
  .superRefine((data, ctx) => {
    requireMediaPolicyAcknowledged(data, ctx);

    const allowed = gradesForConference(data.conference);
    if (!allowed.includes(data.grade)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["grade"],
        message: `Grade must be ${allowed.join(", ")} for this conference`,
      });
    }
    if (data.chaperones.length !== data.chaperoneCount) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["chaperones"],
        message: "Add contact details for each chaperone",
      });
    }

    // MS independent: require guardian contact + parental consent (no DOB).
    if (data.conference === "junior") {
      if (!data.guardianName?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianName"],
          message: "Parent/guardian name is required for middle school registration",
        });
      }
      if (!data.guardianPhone?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianPhone"],
          message:
            "Parent/guardian phone is required for middle school registration",
        });
      } else if (!/^[\d\s+\-().]+$/.test(data.guardianPhone)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianPhone"],
          message: "Enter a valid phone number",
        });
      }
      if (!data.guardianEmail?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianEmail"],
          message:
            "Parent/guardian email is required for middle school registration",
        });
      } else if (!z.string().email().safeParse(data.guardianEmail).success) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["guardianEmail"],
          message: "Enter a valid email",
        });
      }
      if (data.parentalConsent !== true) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["parentalConsent"],
          message:
            "A parent or guardian must consent before we can collect this student’s information",
        });
      }
    }
  });

/** Delegation student registration — school/conference come from the invite. */
export const delegationRegistrationSchema = personalInfoSchema
  .omit({ schoolName: true })
  .merge(emergencyInfoSchema)
  .merge(schoolDelegateExperienceSchema)
  .merge(policiesSchema)
  .extend({
    inviteToken: z.string().min(20, "Invitation token is required"),
    committeePreferences: z
      .array(
        z.object({
          committeeId: z.string().uuid(),
          rank: z.number().int().min(1).max(10),
        }),
      )
      .max(5)
      .default([]),
  })
  .superRefine((data, ctx) => {
    requireMediaPolicyAcknowledged(data, ctx);
  });

export const createSchoolSchema = z
  .object({
    name: z.string().min(2, "School name is required").max(200),
    conference: conferenceSchema,
    address: z.string().min(3, "Billing address is required").max(300),
    city: z.string().min(1, "City is required").max(100),
    state: z.string().min(1, "State is required").max(100),
    country: z.string().min(1, "Country is required").max(100),
    zipCode: z.string().max(20).optional().or(z.literal("")),
    advisors: z.array(advisorSchema).min(1).max(5),
    contactEmail: z.string().max(200).optional().or(z.literal("")),
    contactPhone: z
      .string()
      .max(30)
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => !val || /^[\d\s+\-().]+$/.test(val),
        "Enter a valid phone number",
      ),
    studentRepName: z.string().max(120).optional().or(z.literal("")),
    studentRepEmail: z
      .string()
      .optional()
      .or(z.literal(""))
      .refine(
        (val) => !val || z.string().email().safeParse(val).success,
        "Enter a valid email",
      ),
    paymentMethod: z.enum(["card", "check"]).default("card"),
    preferredLanguage: preferredLanguageSchema,
    maxDelegates: z.coerce.number().int().min(1).max(200),
    /** Paid sponsor attendees — min 1 unless covered by another delegation. */
    sponsorsAttending: z.coerce.number().int().min(0).max(50).default(1),
    sponsorsCoveredByOtherDelegation: z.boolean().default(false),
    sponsorNames: z.array(sponsorNameSchema).max(50).default([]),
    openToOnlineCommittees: z.boolean().default(false),
    dietaryNone: z.coerce.number().int().min(0).max(500).default(0),
    dietaryVegetarian: z.coerce.number().int().min(0).max(500).default(0),
    dietaryVegan: z.coerce.number().int().min(0).max(500).default(0),
    dietaryOther: z.coerce.number().int().min(0).max(500).default(0),
    dietaryOtherSpecify: z.string().max(500).optional().or(z.literal("")),
    experienceBeginner: z.coerce.number().int().min(0).max(500).default(0),
    experienceIntermediate: z.coerce.number().int().min(0).max(500).default(0),
    experienceAdvanced: z.coerce.number().int().min(0).max(500).default(0),
    questionsConcerns: z.string().max(1000).optional().or(z.literal("")),
    mediaPolicyAcknowledged: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    requireMediaPolicyAcknowledged(data, ctx);

    if (
      !data.sponsorsCoveredByOtherDelegation &&
      data.sponsorsAttending < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsorsAttending"],
        message:
          "At least one sponsor is required, unless sponsor fees are already covered by another of your delegations",
      });
    }
    requireSponsorContactNames(data, ctx);

    const experienceTotal =
      data.experienceBeginner +
      data.experienceIntermediate +
      data.experienceAdvanced;
    if (experienceTotal !== data.maxDelegates) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["experienceBeginner"],
        message:
          "Experience level counts must add up to your total number of delegates",
      });
    }

    const dietaryTotal =
      data.dietaryNone +
      data.dietaryVegetarian +
      data.dietaryVegan +
      data.dietaryOther;
    if (dietaryTotal !== data.maxDelegates) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dietaryNone"],
        message: "Dietary preference counts must add up to your total number of delegates",
      });
    }
    if (data.dietaryOther > 0 && !data.dietaryOtherSpecify?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["dietaryOtherSpecify"],
        message: "Specify other dietary preferences",
      });
    }
    if (!data.advisors[0]?.name?.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["advisors", 0, "name"],
        message: "Primary advisor name is required",
      });
    }
    const namedAdvisors = data.advisors.filter((a) => a.name?.trim());
    if (namedAdvisors.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["advisors"],
        message: "Add at least one advisor",
      });
    }
    const primaryEmail =
      data.contactEmail?.trim() || data.advisors[0]?.email?.trim() || "";
    if (!z.string().email().safeParse(primaryEmail).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactEmail"],
        message: "Enter a valid contact email (or advisor 1 email)",
      });
    }
    const primaryPhone =
      data.contactPhone?.trim() || data.advisors[0]?.phone?.trim() || "";
    if (!primaryPhone || primaryPhone.length < 7) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["contactPhone"],
        message: "Enter a valid contact phone (or advisor 1 phone)",
      });
    }
  });

export const createInviteSchema = z.object({
  assignedEmail: z
    .string()
    .email("Enter a valid email")
    .optional()
    .or(z.literal("")),
  expiresInDays: z.coerce.number().int().min(1).max(60).default(14),
});

export const bulkInviteSchema = z.object({
  emails: z
    .array(z.string().email())
    .min(1, "Add at least one email")
    .max(100, "Max 100 invites at once"),
  expiresInDays: z.coerce.number().int().min(1).max(60).default(14),
});

export type IndependentRegistrationInput = z.infer<
  typeof independentRegistrationSchema
>;
export type DelegationRegistrationInput = z.infer<
  typeof delegationRegistrationSchema
>;
export type CreateSchoolInput = z.infer<typeof createSchoolSchema>;
export type CreateInviteInput = z.infer<typeof createInviteSchema>;
export type BulkInviteInput = z.infer<typeof bulkInviteSchema>;

export type PersonalInfoInput = z.infer<typeof personalInfoSchema>;
export type EmergencyInfoInput = z.infer<typeof emergencyInfoSchema>;

export const REGISTRATION_STEPS = [
  { id: 1, title: "Personal", description: "Who you are" },
  { id: 2, title: "Contacts", description: "Safety details" },
  { id: 3, title: "Committees", description: "Preferences" },
  { id: 4, title: "Review", description: "Confirm & pay" },
] as const;

export function parseCsvEmails(csvText: string): string[] {
  const emails = csvText
    .split(/[\n,;]+/)
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(emails)];
}

/** Sponsor-entered school roster row (no student account required). */
const schoolRosterDelegateObjectSchema = z.object({
  schoolId: z.string().uuid(),
  firstName: z.string().min(1, "First name is required").max(100),
  lastName: z.string().min(1, "Last name is required").max(100),
  email: z.string().email("Enter a valid email"),
  phone: z
    .string()
    .max(30)
    .optional()
    .or(z.literal(""))
    .refine(
      (val) => !val || /^[\d\s+\-().]+$/.test(val),
      "Enter a valid phone number",
    ),
  grade: z.string().min(1, "Grade is required").max(50),
  experienceLevel: experienceLevelSchema.default("beginner"),
  dietaryRestrictions: z.string().max(500).optional().or(z.literal("")),
  accessibilityNeeds: z.string().max(500).optional().or(z.literal("")),
  emergencyContactName: z
    .string()
    .min(1, "Emergency contact name is required")
    .max(100),
  emergencyContactPhone: z
    .string()
    .min(7, "Enter a valid phone number")
    .max(30)
    .regex(/^[\d\s+\-().]+$/, "Enter a valid phone number"),
  committeePreferences: z
    .array(
      z.object({
        committeeId: z.string().uuid(),
        rank: z.number().int().min(1).max(10),
      }),
    )
    .max(5)
    .default([]),
});

export const schoolRosterDelegateSchema = schoolRosterDelegateObjectSchema;

export const updateSchoolRosterDelegateSchema =
  schoolRosterDelegateObjectSchema.omit({ schoolId: true }).extend({
    delegateId: z.string().uuid(),
  });

/** Extra delegate seats on a school that has already paid its school and sponsor fees. */
export const additionalDelegatesSchema = z
  .object({
    schoolId: z.string().uuid(),
    additionalDelegates: z.coerce.number().int().min(1).max(200),
    experienceBeginner: z.coerce.number().int().min(0).max(200),
    experienceIntermediate: z.coerce.number().int().min(0).max(200),
    experienceAdvanced: z.coerce.number().int().min(0).max(200),
    paymentMethod: z.enum(["card", "check"]),
  })
  .superRefine((data, ctx) => {
    const experienceTotal =
      data.experienceBeginner +
      data.experienceIntermediate +
      data.experienceAdvanced;
    if (experienceTotal !== data.additionalDelegates) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["experienceBeginner"],
        message:
          "Experience level counts must add up to the number of delegates you are adding",
      });
    }
  });

/** Edit school seat counts before payment (no per-student roster). */
export const updateSchoolDelegationCountsSchema = z
  .object({
    schoolId: z.string().uuid(),
    maxDelegates: z.coerce.number().int().min(1).max(200),
    sponsorsAttending: z.coerce.number().int().min(0).max(50),
    sponsorsCoveredByOtherDelegation: z.boolean().default(false),
    sponsorNames: z.array(sponsorNameSchema).max(50).default([]),
    experienceBeginner: z.coerce.number().int().min(0).max(500),
    experienceIntermediate: z.coerce.number().int().min(0).max(500),
    experienceAdvanced: z.coerce.number().int().min(0).max(500),
  })
  .superRefine((data, ctx) => {
    if (
      !data.sponsorsCoveredByOtherDelegation &&
      data.sponsorsAttending < 1
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sponsorsAttending"],
        message:
          "At least one sponsor is required, unless sponsor fees are already covered by another of your delegations",
      });
    }
    requireSponsorContactNames(data, ctx);
    const experienceTotal =
      data.experienceBeginner +
      data.experienceIntermediate +
      data.experienceAdvanced;
    if (experienceTotal !== data.maxDelegates) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["experienceBeginner"],
        message:
          "Experience level counts must add up to your total number of delegates",
      });
    }
  });

export type SchoolRosterDelegateInput = z.infer<
  typeof schoolRosterDelegateSchema
>;
export type UpdateSchoolRosterDelegateInput = z.infer<
  typeof updateSchoolRosterDelegateSchema
>;
export type UpdateSchoolDelegationCountsInput = z.infer<
  typeof updateSchoolDelegationCountsSchema
>;
export type AdditionalDelegatesInput = z.infer<typeof additionalDelegatesSchema>;

export type { RegistrationConference as Conference };
