"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, schema } from "@/db";
import { getCurrentUser, requireCurrentUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/action-result";
import type { Conference } from "@/lib/conferences";

export type SchoolAssignmentSlotView = {
  id: string;
  committeeId: string;
  committeeName: string;
  countryId: string;
  countryName: string;
  assignedDelegateId: string | null;
  assignedDelegateName: string | null;
  submittedAt: Date | null;
};

export type AllocatableCountry = {
  countryId: string;
  countryName: string;
  committeeId: string;
  committeeName: string;
};

async function requireAdminUser() {
  const { user } = await getCurrentUser();
  if (!user) throw new Error("You must be signed in");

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

async function requireSchoolSponsor(schoolId: string) {
  const user = await requireCurrentUser();
  const db = getDb();
  const [school] = await db
    .select({
      id: schema.schools.id,
      sponsorId: schema.schools.sponsorId,
      conference: schema.schools.conference,
      name: schema.schools.name,
    })
    .from(schema.schools)
    .where(eq(schema.schools.id, schoolId))
    .limit(1);

  if (!school || school.sponsorId !== user.id) {
    throw new Error("School not found or access denied");
  }
  return { user, school };
}

export async function listSchoolAssignmentSlots(
  schoolId: string,
): Promise<ActionResult<SchoolAssignmentSlotView[]>> {
  try {
    if (!z.string().uuid().safeParse(schoolId).success) {
      throw new Error("Invalid school id");
    }

    const db = getDb();
    const rows = await db
      .select({
        id: schema.schoolAssignmentSlots.id,
        committeeId: schema.schoolAssignmentSlots.committeeId,
        committeeName: schema.committees.name,
        countryId: schema.schoolAssignmentSlots.countryId,
        countryName: schema.committeeCountries.name,
        assignedDelegateId: schema.schoolAssignmentSlots.assignedDelegateId,
        delegateFirstName: schema.delegates.firstName,
        delegateLastName: schema.delegates.lastName,
        submittedAt: schema.schoolAssignmentSlots.submittedAt,
      })
      .from(schema.schoolAssignmentSlots)
      .innerJoin(
        schema.committees,
        eq(schema.schoolAssignmentSlots.committeeId, schema.committees.id),
      )
      .innerJoin(
        schema.committeeCountries,
        eq(
          schema.schoolAssignmentSlots.countryId,
          schema.committeeCountries.id,
        ),
      )
      .leftJoin(
        schema.delegates,
        eq(
          schema.schoolAssignmentSlots.assignedDelegateId,
          schema.delegates.id,
        ),
      )
      .where(eq(schema.schoolAssignmentSlots.schoolId, schoolId))
      .orderBy(
        asc(schema.committees.name),
        asc(schema.committeeCountries.sortOrder),
        asc(schema.committeeCountries.name),
      );

    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        committeeId: row.committeeId,
        committeeName: row.committeeName,
        countryId: row.countryId,
        countryName: row.countryName,
        assignedDelegateId: row.assignedDelegateId,
        assignedDelegateName: row.assignedDelegateId
          ? `${row.delegateFirstName} ${row.delegateLastName}`
          : null,
        submittedAt: row.submittedAt,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load school assignment slots",
    };
  }
}

export async function listAllocatableCountriesForSchool(
  schoolId: string,
): Promise<ActionResult<AllocatableCountry[]>> {
  try {
    await requireAdminUser();
    if (!z.string().uuid().safeParse(schoolId).success) {
      throw new Error("Invalid school id");
    }

    const db = getDb();
    const [school] = await db
      .select({
        id: schema.schools.id,
        conference: schema.schools.conference,
      })
      .from(schema.schools)
      .where(eq(schema.schools.id, schoolId))
      .limit(1);

    if (!school) throw new Error("School not found");

    const takenByAssignments = await db
      .select({ countryId: schema.committeeAssignments.countryId })
      .from(schema.committeeAssignments)
      .where(isNotNull(schema.committeeAssignments.countryId));

    const takenBySlots = await db
      .select({ countryId: schema.schoolAssignmentSlots.countryId })
      .from(schema.schoolAssignmentSlots);

    const taken = new Set(
      [
        ...takenByAssignments.map((r) => r.countryId),
        ...takenBySlots.map((r) => r.countryId),
      ].filter((id): id is string => Boolean(id)),
    );

    const rows = await db
      .select({
        countryId: schema.committeeCountries.id,
        countryName: schema.committeeCountries.name,
        committeeId: schema.committees.id,
        committeeName: schema.committees.name,
      })
      .from(schema.committeeCountries)
      .innerJoin(
        schema.committees,
        eq(schema.committeeCountries.committeeId, schema.committees.id),
      )
      .where(eq(schema.committees.conference, school.conference))
      .orderBy(
        asc(schema.committees.name),
        asc(schema.committeeCountries.sortOrder),
        asc(schema.committeeCountries.name),
      );

    return {
      success: true,
      data: rows
        .filter((row) => !taken.has(row.countryId))
        .map((row) => ({
          countryId: row.countryId,
          countryName: row.countryName,
          committeeId: row.committeeId,
          committeeName: row.committeeName,
        })),
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to load allocatable countries",
    };
  }
}

export async function allocateSchoolAssignmentSlot(input: {
  schoolId: string;
  countryId: string;
}): Promise<ActionResult<{ slotId: string }>> {
  try {
    await requireAdminUser();
    const schoolId = z.string().uuid().parse(input.schoolId);
    const countryId = z.string().uuid().parse(input.countryId);
    const db = getDb();

    const [school] = await db
      .select({
        id: schema.schools.id,
        conference: schema.schools.conference,
      })
      .from(schema.schools)
      .where(eq(schema.schools.id, schoolId))
      .limit(1);
    if (!school) throw new Error("School not found");

    const [country] = await db
      .select({
        id: schema.committeeCountries.id,
        committeeId: schema.committeeCountries.committeeId,
        conference: schema.committees.conference,
      })
      .from(schema.committeeCountries)
      .innerJoin(
        schema.committees,
        eq(schema.committeeCountries.committeeId, schema.committees.id),
      )
      .where(eq(schema.committeeCountries.id, countryId))
      .limit(1);

    if (!country) throw new Error("Country not found");
    if (country.conference !== school.conference) {
      throw new Error("Country is for a different conference");
    }

    const [alreadyAssigned] = await db
      .select({ id: schema.committeeAssignments.id })
      .from(schema.committeeAssignments)
      .where(eq(schema.committeeAssignments.countryId, countryId))
      .limit(1);
    if (alreadyAssigned) {
      throw new Error("That country is already assigned to a delegate");
    }

    const [alreadySlotted] = await db
      .select({ id: schema.schoolAssignmentSlots.id })
      .from(schema.schoolAssignmentSlots)
      .where(eq(schema.schoolAssignmentSlots.countryId, countryId))
      .limit(1);
    if (alreadySlotted) {
      throw new Error("That country is already allocated to a school");
    }

    const [inserted] = await db
      .insert(schema.schoolAssignmentSlots)
      .values({
        schoolId,
        committeeId: country.committeeId,
        countryId,
      })
      .returning({ id: schema.schoolAssignmentSlots.id });

    revalidatePath(`/dashboard/admin/schools/${schoolId}`);
    revalidatePath("/dashboard/admin/assignments");
    revalidatePath("/dashboard/sponsor");

    return { success: true, data: { slotId: inserted!.id } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to allocate committee/country to school",
    };
  }
}

export async function removeSchoolAssignmentSlot(
  slotId: string,
): Promise<ActionResult<{ removed: true }>> {
  try {
    await requireAdminUser();
    if (!z.string().uuid().safeParse(slotId).success) {
      throw new Error("Invalid slot id");
    }

    const db = getDb();
    const [slot] = await db
      .select()
      .from(schema.schoolAssignmentSlots)
      .where(eq(schema.schoolAssignmentSlots.id, slotId))
      .limit(1);

    if (!slot) throw new Error("Slot not found");

    if (slot.assignedDelegateId) {
      await db
        .delete(schema.committeeAssignments)
        .where(
          and(
            eq(schema.committeeAssignments.delegateId, slot.assignedDelegateId),
            eq(schema.committeeAssignments.countryId, slot.countryId),
          ),
        );
    }

    await db
      .delete(schema.schoolAssignmentSlots)
      .where(eq(schema.schoolAssignmentSlots.id, slotId));

    revalidatePath(`/dashboard/admin/schools/${slot.schoolId}`);
    revalidatePath("/dashboard/admin/assignments");
    revalidatePath("/dashboard/sponsor");

    return { success: true, data: { removed: true } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to remove school slot",
    };
  }
}

export async function saveSchoolSlotMappings(input: {
  schoolId: string;
  mappings: Array<{ slotId: string; delegateId: string | null }>;
  submit: boolean;
}): Promise<ActionResult<{ saved: number }>> {
  try {
    const schoolId = z.string().uuid().parse(input.schoolId);
    const { user, school } = await requireSchoolSponsor(schoolId);
    const db = getDb();

    const mappings = z
      .array(
        z.object({
          slotId: z.string().uuid(),
          delegateId: z.string().uuid().nullable(),
        }),
      )
      .parse(input.mappings);

    const slots = await db
      .select()
      .from(schema.schoolAssignmentSlots)
      .where(eq(schema.schoolAssignmentSlots.schoolId, schoolId));

    const slotById = new Map(slots.map((s) => [s.id, s]));
    for (const mapping of mappings) {
      if (!slotById.has(mapping.slotId)) {
        throw new Error("One of the slots does not belong to this school");
      }
    }

    const delegateIds = mappings
      .map((m) => m.delegateId)
      .filter((id): id is string => Boolean(id));

    if (new Set(delegateIds).size !== delegateIds.length) {
      throw new Error("Each delegate can only be mapped to one seat");
    }

    if (delegateIds.length > 0) {
      const schoolDelegates = await db
        .select({ id: schema.delegates.id })
        .from(schema.delegates)
        .where(
          and(
            eq(schema.delegates.schoolId, schoolId),
            inArray(schema.delegates.id, delegateIds),
          ),
        );
      if (schoolDelegates.length !== delegateIds.length) {
        throw new Error("Delegates must belong to this school roster");
      }
    }

    const now = new Date();
    let saved = 0;

    for (const mapping of mappings) {
      const slot = slotById.get(mapping.slotId)!;
      const previousDelegateId = slot.assignedDelegateId;

      await db
        .update(schema.schoolAssignmentSlots)
        .set({
          assignedDelegateId: mapping.delegateId,
          submittedAt: input.submit ? now : slot.submittedAt,
          updatedAt: now,
        })
        .where(eq(schema.schoolAssignmentSlots.id, mapping.slotId));

      if (
        previousDelegateId &&
        previousDelegateId !== mapping.delegateId
      ) {
        await db
          .delete(schema.committeeAssignments)
          .where(
            and(
              eq(schema.committeeAssignments.delegateId, previousDelegateId),
              eq(schema.committeeAssignments.countryId, slot.countryId),
            ),
          );
      }

      if (input.submit && mapping.delegateId) {
        const existing = await db
          .select({ id: schema.committeeAssignments.id })
          .from(schema.committeeAssignments)
          .where(eq(schema.committeeAssignments.delegateId, mapping.delegateId))
          .limit(1);

        if (existing[0]) {
          await db
            .update(schema.committeeAssignments)
            .set({
              committeeId: slot.committeeId,
              countryId: slot.countryId,
              assignedBy: user.id,
              isManualOverride: true,
            })
            .where(eq(schema.committeeAssignments.id, existing[0].id));
        } else {
          await db.insert(schema.committeeAssignments).values({
            delegateId: mapping.delegateId,
            committeeId: slot.committeeId,
            countryId: slot.countryId,
            assignedBy: user.id,
            isManualOverride: true,
          });
        }
      }

      saved += 1;
    }

    if (input.submit) {
      // Clear assignment rows for slots left empty on this submit
      const emptied = mappings.filter((m) => !m.delegateId);
      for (const mapping of emptied) {
        const slot = slotById.get(mapping.slotId)!;
        if (slot.assignedDelegateId) {
          await db
            .delete(schema.committeeAssignments)
            .where(
              and(
                eq(
                  schema.committeeAssignments.delegateId,
                  slot.assignedDelegateId,
                ),
                eq(schema.committeeAssignments.countryId, slot.countryId),
              ),
            );
        }
      }
    }

    revalidatePath("/dashboard/sponsor");
    revalidatePath(`/dashboard/admin/schools/${schoolId}`);
    revalidatePath("/dashboard/admin/assignments");
    void school;

    return { success: true, data: { saved } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to save school seat mappings",
    };
  }
}

/** Country IDs held by school packages (not yet necessarily on a delegate). */
export async function listSchoolHeldCountryIds(
  conference?: Conference,
): Promise<string[]> {
  const db = getDb();
  const rows = await db
    .select({
      countryId: schema.schoolAssignmentSlots.countryId,
      conference: schema.committees.conference,
    })
    .from(schema.schoolAssignmentSlots)
    .innerJoin(
      schema.committees,
      eq(schema.schoolAssignmentSlots.committeeId, schema.committees.id),
    );

  return rows
    .filter((row) => !conference || row.conference === conference)
    .map((row) => row.countryId);
}
