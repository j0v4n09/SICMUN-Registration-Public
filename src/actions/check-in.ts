"use server";

import { revalidatePath } from "next/cache";
import { and, asc, count, eq, ilike, or, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/action-result";
import type { Conference } from "@/lib/conferences";

async function requireStaff() {
  const { user } = await getCurrentUser();
  if (!user) throw new Error("You must be signed in");

  const db = getDb();
  const [profile] = await db
    .select({ role: schema.profiles.role })
    .from(schema.profiles)
    .where(eq(schema.profiles.id, user.id))
    .limit(1);

  if (profile?.role !== "admin" && profile?.role !== "sponsor") {
    throw new Error("Staff access required");
  }

  return { user, role: profile.role as "admin" | "sponsor" };
}

export type CheckInDelegate = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  conference: Conference;
  schoolName: string | null;
  grade: string | null;
  registrationStatus: string;
  checkedInAt: Date | null;
  committeeName: string | null;
  countryName: string | null;
  phone: string | null;
  dietaryRestrictions: string | null;
  accessibilityNeeds: string | null;
  emergencyContactName: string | null;
  emergencyContactPhone: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
};

export async function searchCheckInDelegates(options: {
  query?: string;
  conference?: Conference;
}): Promise<ActionResult<CheckInDelegate[]>> {
  try {
    await requireStaff();
    const db = getDb();
    const filters = [
      eq(schema.delegates.registrationStatus, "active"),
    ];

    if (options.conference) {
      filters.push(eq(schema.delegates.conference, options.conference));
    }

    if (options.query?.trim()) {
      const q = `%${options.query.trim()}%`;
      filters.push(
        or(
          ilike(schema.delegates.firstName, q),
          ilike(schema.delegates.lastName, q),
          ilike(schema.delegates.email, q),
          ilike(schema.delegates.schoolName, q),
        )!,
      );
    }

    const rows = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        email: schema.delegates.email,
        conference: schema.delegates.conference,
        schoolName: schema.delegates.schoolName,
        grade: schema.delegates.grade,
        registrationStatus: schema.delegates.registrationStatus,
        checkedInAt: schema.delegates.checkedInAt,
        committeeName: schema.committees.name,
        countryName: schema.committeeCountries.name,
        phone: schema.delegates.phone,
        dietaryRestrictions: schema.delegates.dietaryRestrictions,
        accessibilityNeeds: schema.delegates.accessibilityNeeds,
        emergencyContactName: schema.delegates.emergencyContactName,
        emergencyContactPhone: schema.delegates.emergencyContactPhone,
        guardianName: schema.delegates.guardianName,
        guardianPhone: schema.delegates.guardianPhone,
      })
      .from(schema.delegates)
      .leftJoin(
        schema.committeeAssignments,
        eq(schema.committeeAssignments.delegateId, schema.delegates.id),
      )
      .leftJoin(
        schema.committees,
        eq(schema.committeeAssignments.committeeId, schema.committees.id),
      )
      .leftJoin(
        schema.committeeCountries,
        eq(schema.committeeAssignments.countryId, schema.committeeCountries.id),
      )
      .where(and(...filters))
      .orderBy(asc(schema.delegates.lastName), asc(schema.delegates.firstName))
      .limit(50);

    return { success: true, data: rows };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Search failed",
    };
  }
}

export async function setCheckedIn(
  delegateId: string,
  checkedIn: boolean,
): Promise<ActionResult> {
  try {
    await requireStaff();
    const db = getDb();

    await db
      .update(schema.delegates)
      .set({
        checkedInAt: checkedIn ? new Date() : null,
        updatedAt: new Date(),
      })
      .where(eq(schema.delegates.id, delegateId));

    revalidatePath("/dashboard/admin/check-in");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Check-in update failed",
    };
  }
}

export async function getCheckInStats(
  conference?: Conference,
): Promise<
  ActionResult<{ totalActive: number; checkedIn: number; remaining: number }>
> {
  try {
    await requireStaff();
    const db = getDb();
    const filters = [eq(schema.delegates.registrationStatus, "active")];
    if (conference) {
      filters.push(eq(schema.delegates.conference, conference));
    }

    const [stats] = await db
      .select({
        totalActive: count(),
        checkedIn: sql<number>`count(*) filter (where ${schema.delegates.checkedInAt} is not null)`,
      })
      .from(schema.delegates)
      .where(and(...filters));

    const totalActive = Number(stats?.totalActive ?? 0);
    const checkedIn = Number(stats?.checkedIn ?? 0);

    return {
      success: true,
      data: {
        totalActive,
        checkedIn,
        remaining: Math.max(0, totalActive - checkedIn),
      },
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load stats",
    };
  }
}
