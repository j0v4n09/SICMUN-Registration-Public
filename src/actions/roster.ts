"use server";

import { revalidatePath } from "next/cache";
import { and, eq, ne, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireCurrentUser } from "@/lib/supabase/server";
import {
  asRegistrationConference,
  gradesForConference,
  type Conference,
} from "@/lib/conferences";
import type { ActionResult } from "@/lib/action-result";
import { syncSchoolPendingCheckPayment } from "@/lib/payments/check-records";
import { saveDelegateCommitteePreferences } from "@/actions/registration";
import { AdminAlertEmail } from "@/emails";
import { notifyAdmins } from "@/lib/emails/notify-admins";
import {
  schoolRosterDelegateSchema,
  updateSchoolRosterDelegateSchema,
  type SchoolRosterDelegateInput,
  type UpdateSchoolRosterDelegateInput,
} from "@/lib/validations/registration";

const requireUser = requireCurrentUser;

async function requireSponsorSchool(schoolId: string, userId: string) {
  const db = getDb();
  const [school] = await db
    .select()
    .from(schema.schools)
    .where(
      and(
        eq(schema.schools.id, schoolId),
        eq(schema.schools.sponsorId, userId),
      ),
    )
    .limit(1);

  if (!school) {
    throw new Error("School not found or access denied");
  }

  return school;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function emptyToNull(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

async function assertRosterCapacity(schoolId: string, maxDelegates: number | null) {
  if (!maxDelegates) return;
  const db = getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(schema.delegates)
    .where(eq(schema.delegates.schoolId, schoolId));

  if ((row?.count ?? 0) >= maxDelegates) {
    throw new Error(
      `Roster is full (${maxDelegates} delegate${maxDelegates === 1 ? "" : "s"} max)`,
    );
  }
}

async function assertUniqueEmailInSchool(
  schoolId: string,
  email: string,
  excludeDelegateId?: string,
) {
  const db = getDb();
  const filters = [
    eq(schema.delegates.schoolId, schoolId),
    eq(schema.delegates.email, email),
  ];
  if (excludeDelegateId) {
    filters.push(ne(schema.delegates.id, excludeDelegateId));
  }

  const [existing] = await db
    .select({ id: schema.delegates.id })
    .from(schema.delegates)
    .where(and(...filters))
    .limit(1);

  if (existing) {
    throw new Error(`A delegate with email ${email} is already on this roster`);
  }
}

function assertGrade(conference: Conference, grade: string) {
  const allowed = gradesForConference(asRegistrationConference(conference));
  if (!allowed.includes(grade)) {
    throw new Error(
      `Grade must be ${allowed.join(", ")} for this conference`,
    );
  }
}

export async function addSchoolDelegate(
  input: SchoolRosterDelegateInput,
): Promise<ActionResult<{ delegateId: string }>> {
  try {
    const user = await requireUser();
    const parsed = schoolRosterDelegateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid delegate details",
      };
    }

    const data = parsed.data;
    const school = await requireSponsorSchool(data.schoolId, user.id);
    const email = normalizeEmail(data.email);
    assertGrade(school.conference, data.grade);
    await assertRosterCapacity(school.id, school.maxDelegates);
    await assertUniqueEmailInSchool(school.id, email);

    const db = getDb();
    const [delegate] = await db
      .insert(schema.delegates)
      .values({
        profileId: null,
        schoolId: school.id,
        conference: asRegistrationConference(school.conference),
        registrationType: "delegation_school_pay",
        registrationStatus: "draft",
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email,
        phone: emptyToNull(data.phone),
        schoolName: school.name,
        grade: data.grade,
        dietaryRestrictions: emptyToNull(data.dietaryRestrictions),
        accessibilityNeeds: emptyToNull(data.accessibilityNeeds),
        emergencyContactName: data.emergencyContactName.trim(),
        emergencyContactPhone: data.emergencyContactPhone.trim(),
        experienceLevel: data.experienceLevel,
        policiesAcceptedAt: new Date(),
      })
      .returning({ id: schema.delegates.id });

    if (!delegate) {
      return { success: false, error: "Failed to add delegate" };
    }

    await saveDelegateCommitteePreferences(
      delegate.id,
      data.committeePreferences ?? [],
    );

    await syncSchoolPendingCheckPayment(school.id);
    revalidatePath("/dashboard/sponsor");

    void notifyAdmins({
      subject: `Roster add: ${data.firstName} ${data.lastName} · ${school.name}`,
      html: AdminAlertEmail({
        heading: "School roster delegate added",
        bodyHtml: `
          <p style="margin:0 0 12px;color:#64748B;font-size:15px;line-height:1.6;">
            <strong style="color:#0F172A;">${data.firstName} ${data.lastName}</strong> (${data.email}) was added to <strong style="color:#0F172A;">${school.name}</strong>.
          </p>
          <p style="margin:0;color:#64748B;font-size:15px;line-height:1.6;">
            Grade ${data.grade} · Experience: ${data.experienceLevel} · Preferences: ${(data.committeePreferences ?? []).length}
          </p>
        `,
      }),
    });

    return { success: true, data: { delegateId: delegate.id } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to add delegate",
    };
  }
}

export async function updateSchoolDelegate(
  input: UpdateSchoolRosterDelegateInput,
): Promise<ActionResult<{ delegateId: string }>> {
  try {
    const user = await requireUser();
    const parsed = updateSchoolRosterDelegateSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid delegate details",
      };
    }

    const data = parsed.data;
    const db = getDb();
    const [existing] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.id, data.delegateId))
      .limit(1);

    if (!existing?.schoolId) {
      return { success: false, error: "Delegate not found" };
    }

    const school = await requireSponsorSchool(existing.schoolId, user.id);
    if (existing.registrationStatus === "active") {
      return {
        success: false,
        error: "Paid delegates cannot be edited. Contact support for changes.",
      };
    }

    const email = normalizeEmail(data.email);
    assertGrade(school.conference, data.grade);
    await assertUniqueEmailInSchool(school.id, email, existing.id);

    await db
      .update(schema.delegates)
      .set({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email,
        phone: emptyToNull(data.phone),
        grade: data.grade,
        dietaryRestrictions: emptyToNull(data.dietaryRestrictions),
        accessibilityNeeds: emptyToNull(data.accessibilityNeeds),
        emergencyContactName: data.emergencyContactName.trim(),
        emergencyContactPhone: data.emergencyContactPhone.trim(),
        experienceLevel: data.experienceLevel,
        updatedAt: new Date(),
      })
      .where(eq(schema.delegates.id, existing.id));

    await saveDelegateCommitteePreferences(
      existing.id,
      data.committeePreferences ?? [],
    );

    revalidatePath("/dashboard/sponsor");
    return { success: true, data: { delegateId: existing.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to update delegate",
    };
  }
}

export async function removeSchoolDelegate(
  delegateId: string,
): Promise<ActionResult<{ removed: true }>> {
  try {
    const user = await requireUser();
    const db = getDb();
    const [existing] = await db
      .select()
      .from(schema.delegates)
      .where(eq(schema.delegates.id, delegateId))
      .limit(1);

    if (!existing?.schoolId) {
      return { success: false, error: "Delegate not found" };
    }

    await requireSponsorSchool(existing.schoolId, user.id);

    if (existing.registrationStatus === "active") {
      return {
        success: false,
        error: "Paid delegates cannot be removed. Contact support for changes.",
      };
    }

    await db
      .delete(schema.delegates)
      .where(eq(schema.delegates.id, delegateId));

    await syncSchoolPendingCheckPayment(existing.schoolId);
    revalidatePath("/dashboard/sponsor");
    return { success: true, data: { removed: true } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to remove delegate",
    };
  }
}

type CsvRow = {
  firstName: string;
  lastName: string;
  email: string;
  grade: string;
  phone?: string;
  experienceLevel?: string;
  dietaryRestrictions?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
};

function parseRosterCsv(csvText: string): CsvRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const split = (line: string) =>
    line.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/).map((cell) =>
      cell.trim().replace(/^"|"$/g, ""),
    );

  const headerCells = split(lines[0]!).map((h) => h.toLowerCase());
  const hasHeader = headerCells.some((h) =>
    ["first_name", "firstname", "email", "last_name", "lastname"].includes(h),
  );

  const rows = hasHeader ? lines.slice(1) : lines;
  const indexOf = (...aliases: string[]) => {
    for (const alias of aliases) {
      const idx = headerCells.indexOf(alias);
      if (idx >= 0) return idx;
    }
    return -1;
  };

  const firstIdx = hasHeader ? indexOf("first_name", "firstname", "first") : 0;
  const lastIdx = hasHeader ? indexOf("last_name", "lastname", "last") : 1;
  const emailIdx = hasHeader ? indexOf("email") : 2;
  const gradeIdx = hasHeader ? indexOf("grade") : 3;
  const phoneIdx = hasHeader ? indexOf("phone") : 4;
  const experienceIdx = hasHeader
    ? indexOf("experience_level", "experience")
    : 5;
  const dietaryIdx = hasHeader
    ? indexOf("dietary_restrictions", "dietary")
    : 6;
  const emergencyNameIdx = hasHeader
    ? indexOf("emergency_contact_name", "emergency_name")
    : 7;
  const emergencyPhoneIdx = hasHeader
    ? indexOf("emergency_contact_phone", "emergency_phone")
    : 8;

  return rows.map((line) => {
    const cells = split(line);
    return {
      firstName: cells[firstIdx] ?? "",
      lastName: cells[lastIdx] ?? "",
      email: cells[emailIdx] ?? "",
      grade: cells[gradeIdx] ?? "",
      phone: phoneIdx >= 0 ? cells[phoneIdx] : "",
      experienceLevel: experienceIdx >= 0 ? cells[experienceIdx] : "beginner",
      dietaryRestrictions: dietaryIdx >= 0 ? cells[dietaryIdx] : "",
      emergencyContactName:
        emergencyNameIdx >= 0 ? cells[emergencyNameIdx] : "TBD",
      emergencyContactPhone:
        emergencyPhoneIdx >= 0 ? cells[emergencyPhoneIdx] : "0000000000",
    };
  });
}

export async function importSchoolRosterCsv(
  schoolId: string,
  csvText: string,
): Promise<ActionResult<{ created: number; skipped: number; errors: string[] }>> {
  try {
    const user = await requireUser();
    const school = await requireSponsorSchool(schoolId, user.id);
    const rows = parseRosterCsv(csvText);

    if (rows.length === 0) {
      return { success: false, error: "No rows found in CSV" };
    }

    let created = 0;
    let skipped = 0;
    const errors: string[] = [];

    for (const [index, row] of rows.entries()) {
      const lineLabel = `Row ${index + 1}`;
      const result = await addSchoolDelegate({
        schoolId: school.id,
        firstName: row.firstName,
        lastName: row.lastName,
        email: row.email,
        phone: row.phone ?? "",
        grade: row.grade,
        experienceLevel:
          row.experienceLevel === "intermediate" ||
          row.experienceLevel === "advanced"
            ? row.experienceLevel
            : "beginner",
        dietaryRestrictions: row.dietaryRestrictions ?? "",
        accessibilityNeeds: "",
        emergencyContactName: row.emergencyContactName || "TBD",
        emergencyContactPhone: row.emergencyContactPhone || "0000000000",
        committeePreferences: [],
      });

      if (!result.success) {
        skipped += 1;
        errors.push(`${lineLabel}: ${result.error}`);
        continue;
      }
      created += 1;
    }

    revalidatePath("/dashboard/sponsor");
    return {
      success: true,
      data: { created, skipped, errors: errors.slice(0, 10) },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to import roster CSV",
    };
  }
}
