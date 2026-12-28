"use server";

import { revalidatePath } from "next/cache";
import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { getCurrentUser } from "@/lib/supabase/server";
import type { ActionResult } from "@/lib/action-result";
import type { Conference } from "@/lib/conferences";
import { getResend, EMAIL_FROM } from "@/lib/resend";
import { CommitteeAssignmentEmail } from "@/emails";
import { runAssignmentAlgorithm } from "@/lib/assignments/algorithm";
import { listSchoolHeldCountryIds } from "@/actions/school-assignments";
import type {
  AssignmentBoard,
  AssignmentBoardCommittee,
  AssignmentBoardCountry,
  AssignmentBoardDelegate,
} from "@/lib/assignments/types";

export type {
  AssignmentBoard,
  AssignmentBoardCommittee,
  AssignmentBoardCountry,
  AssignmentBoardDelegate,
};

async function requireAdmin() {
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

export async function getAssignmentBoard(
  conference: Conference,
): Promise<ActionResult<AssignmentBoard>> {
  try {
    await requireAdmin();
    const db = getDb();

    const committees = await db
      .select({
        id: schema.committees.id,
        name: schema.committees.name,
        capacity: schema.committees.capacity,
        chairName: schema.committees.chairName,
      })
      .from(schema.committees)
      .where(
        and(
          eq(schema.committees.conference, conference),
          eq(schema.committees.isOpen, true),
        ),
      )
      .orderBy(asc(schema.committees.sortOrder), asc(schema.committees.name));

    const committeeIds = committees.map((c) => c.id);
    const countries =
      committeeIds.length === 0
        ? []
        : await db
            .select({
              id: schema.committeeCountries.id,
              committeeId: schema.committeeCountries.committeeId,
              name: schema.committeeCountries.name,
            })
            .from(schema.committeeCountries)
            .where(inArray(schema.committeeCountries.committeeId, committeeIds))
            .orderBy(
              asc(schema.committeeCountries.sortOrder),
              asc(schema.committeeCountries.name),
            );

    const countriesByCommittee = new Map<string, AssignmentBoardCountry[]>();
    for (const country of countries) {
      const list = countriesByCommittee.get(country.committeeId) ?? [];
      list.push({ id: country.id, name: country.name });
      countriesByCommittee.set(country.committeeId, list);
    }

    const delegates = await db
      .select({
        id: schema.delegates.id,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
        email: schema.delegates.email,
        schoolId: schema.delegates.schoolId,
        schoolName: schema.delegates.schoolName,
        experienceLevel: schema.delegates.experienceLevel,
      })
      .from(schema.delegates)
      .where(
        and(
          eq(schema.delegates.conference, conference),
          eq(schema.delegates.registrationStatus, "active"),
        ),
      )
      .orderBy(asc(schema.delegates.lastName), asc(schema.delegates.firstName));

    const delegateIds = delegates.map((d) => d.id);

    const preferences =
      delegateIds.length === 0
        ? []
        : await db
            .select({
              delegateId: schema.committeePreferences.delegateId,
              committeeId: schema.committeePreferences.committeeId,
              rank: schema.committeePreferences.rank,
            })
            .from(schema.committeePreferences)
            .where(inArray(schema.committeePreferences.delegateId, delegateIds));

    const assignments =
      delegateIds.length === 0
        ? []
        : await db
            .select({
              delegateId: schema.committeeAssignments.delegateId,
              committeeId: schema.committeeAssignments.committeeId,
              countryId: schema.committeeAssignments.countryId,
              isManualOverride: schema.committeeAssignments.isManualOverride,
            })
            .from(schema.committeeAssignments)
            .where(inArray(schema.committeeAssignments.delegateId, delegateIds));

    const prefsByDelegate = new Map<
      string,
      Array<{ committeeId: string; rank: number }>
    >();
    for (const pref of preferences) {
      const list = prefsByDelegate.get(pref.delegateId) ?? [];
      list.push({ committeeId: pref.committeeId, rank: pref.rank });
      prefsByDelegate.set(pref.delegateId, list);
    }

    const assignmentByDelegate = new Map(
      assignments.map((row) => [
        row.delegateId,
        {
          committeeId: row.committeeId,
          countryId: row.countryId,
          isManualOverride: row.isManualOverride,
        },
      ]),
    );

    const schoolHeldCountryIds = await listSchoolHeldCountryIds(conference);

    return {
      success: true,
      data: {
        conference,
        schoolHeldCountryIds,
        committees: committees.map((committee) => ({
          ...committee,
          countries: countriesByCommittee.get(committee.id) ?? [],
        })),
        delegates: delegates.map((delegate) => {
          const assignment = assignmentByDelegate.get(delegate.id);
          return {
            ...delegate,
            preferences: (prefsByDelegate.get(delegate.id) ?? []).sort(
              (a, b) => a.rank - b.rank,
            ),
            assignedCommitteeId: assignment?.committeeId ?? null,
            assignedCountryId: assignment?.countryId ?? null,
            isManualOverride: assignment?.isManualOverride ?? false,
          };
        }),
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load assignments",
    };
  }
}

export async function saveAssignments(input: {
  conference: Conference;
  assignments: Array<{
    delegateId: string;
    committeeId: string | null;
    countryId?: string | null;
    isManualOverride?: boolean;
  }>;
  notify?: boolean;
}): Promise<ActionResult<{ saved: number }>> {
  try {
    const admin = await requireAdmin();
    const db = getDb();

    const activeDelegates = await db
      .select({ id: schema.delegates.id })
      .from(schema.delegates)
      .where(
        and(
          eq(schema.delegates.conference, input.conference),
          eq(schema.delegates.registrationStatus, "active"),
        ),
      );

    const activeIds = new Set(activeDelegates.map((d) => d.id));

    if (activeIds.size > 0) {
      await db
        .delete(schema.committeeAssignments)
        .where(inArray(schema.committeeAssignments.delegateId, [...activeIds]));
    }

    const toInsert = input.assignments.filter(
      (row) => row.committeeId && activeIds.has(row.delegateId),
    );

    // A country only counts if it belongs to the committee the delegate landed
    // in, and no two delegates may hold the same one.
    const requestedCountryIds = toInsert
      .map((row) => row.countryId)
      .filter((id): id is string => Boolean(id));

    const validCountryCommittee = new Map<string, string>();
    if (requestedCountryIds.length > 0) {
      const rows = await db
        .select({
          id: schema.committeeCountries.id,
          committeeId: schema.committeeCountries.committeeId,
        })
        .from(schema.committeeCountries)
        .where(inArray(schema.committeeCountries.id, requestedCountryIds));
      for (const row of rows) {
        validCountryCommittee.set(row.id, row.committeeId);
      }
    }

    const claimedCountries = new Set<string>();
    const resolveCountryId = (row: (typeof toInsert)[number]) => {
      const countryId = row.countryId;
      if (!countryId) return null;
      if (validCountryCommittee.get(countryId) !== row.committeeId) return null;
      if (claimedCountries.has(countryId)) return null;
      claimedCountries.add(countryId);
      return countryId;
    };

    const rowsToInsert = toInsert.map((row) => ({
      delegateId: row.delegateId,
      committeeId: row.committeeId!,
      countryId: resolveCountryId(row),
      assignedBy: admin.id,
      isManualOverride: row.isManualOverride ?? false,
    }));

    if (rowsToInsert.length > 0) {
      await db.insert(schema.committeeAssignments).values(rowsToInsert);
    }

    if (input.notify && toInsert.length > 0) {
      const committeeMap = new Map(
        (
          await db
            .select({
              id: schema.committees.id,
              name: schema.committees.name,
              chairName: schema.committees.chairName,
            })
            .from(schema.committees)
        ).map((c) => [c.id, c]),
      );

      const delegates = await db
        .select({
          id: schema.delegates.id,
          email: schema.delegates.email,
          firstName: schema.delegates.firstName,
          preferredName: schema.delegates.preferredName,
        })
        .from(schema.delegates)
        .where(
          inArray(
            schema.delegates.id,
            toInsert.map((row) => row.delegateId),
          ),
        );

      const countryNames = new Map(
        claimedCountries.size === 0
          ? []
          : (
              await db
                .select({
                  id: schema.committeeCountries.id,
                  name: schema.committeeCountries.name,
                })
                .from(schema.committeeCountries)
                .where(
                  inArray(schema.committeeCountries.id, [...claimedCountries]),
                )
            ).map((c) => [c.id, c.name] as const),
      );

      try {
        const resend = getResend();
        for (const row of rowsToInsert) {
          const delegate = delegates.find((d) => d.id === row.delegateId);
          const committee = committeeMap.get(row.committeeId);
          if (!delegate?.email || !committee) continue;
          const countryName = row.countryId
            ? countryNames.get(row.countryId)
            : undefined;
          await resend.emails.send({
            from: EMAIL_FROM,
            to: delegate.email,
            subject: countryName
              ? `Committee assignment: ${committee.name} — ${countryName}`
              : `Committee assignment: ${committee.name}`,
            html: CommitteeAssignmentEmail({
              delegateName: delegate.preferredName || delegate.firstName,
              committeeName: committee.name,
              countryName,
              chairName: committee.chairName ?? undefined,
            }),
          });
        }
      } catch (emailError) {
        console.error("Assignment email failed:", emailError);
      }
    }

    revalidatePath("/dashboard/admin");
    revalidatePath("/dashboard/delegate");
    return { success: true, data: { saved: toInsert.length } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to save assignments",
    };
  }
}

export type CommitteeCountry = {
  id: string;
  name: string;
  sortOrder: number;
  assignedDelegateName: string | null;
};

export async function listCommitteeCountries(
  committeeId: string,
): Promise<ActionResult<CommitteeCountry[]>> {
  try {
    await requireAdmin();
    const db = getDb();

    const rows = await db
      .select({
        id: schema.committeeCountries.id,
        name: schema.committeeCountries.name,
        sortOrder: schema.committeeCountries.sortOrder,
        firstName: schema.delegates.firstName,
        lastName: schema.delegates.lastName,
      })
      .from(schema.committeeCountries)
      .leftJoin(
        schema.committeeAssignments,
        eq(schema.committeeAssignments.countryId, schema.committeeCountries.id),
      )
      .leftJoin(
        schema.delegates,
        eq(schema.committeeAssignments.delegateId, schema.delegates.id),
      )
      .where(eq(schema.committeeCountries.committeeId, committeeId))
      .orderBy(
        asc(schema.committeeCountries.sortOrder),
        asc(schema.committeeCountries.name),
      );

    return {
      success: true,
      data: rows.map((row) => ({
        id: row.id,
        name: row.name,
        sortOrder: row.sortOrder,
        assignedDelegateName:
          row.firstName && row.lastName
            ? `${row.firstName} ${row.lastName}`
            : null,
      })),
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to load countries",
    };
  }
}

/**
 * Replaces a committee's country list. Names already in place keep their id so
 * existing delegate assignments survive an edit.
 */
export async function setCommitteeCountries(
  committeeId: string,
  names: string[],
): Promise<ActionResult<{ count: number }>> {
  try {
    await requireAdmin();
    const db = getDb();

    const cleaned: string[] = [];
    const seen = new Set<string>();
    for (const raw of names) {
      const name = raw.trim();
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      cleaned.push(name);
    }

    const existing = await db
      .select({
        id: schema.committeeCountries.id,
        name: schema.committeeCountries.name,
      })
      .from(schema.committeeCountries)
      .where(eq(schema.committeeCountries.committeeId, committeeId));

    const keepNames = new Set(cleaned);
    const removed = existing.filter((row) => !keepNames.has(row.name));
    if (removed.length > 0) {
      await db.delete(schema.committeeCountries).where(
        inArray(
          schema.committeeCountries.id,
          removed.map((row) => row.id),
        ),
      );
    }

    const existingNames = new Set(existing.map((row) => row.name));
    const added = cleaned.filter((name) => !existingNames.has(name));
    if (added.length > 0) {
      await db.insert(schema.committeeCountries).values(
        added.map((name) => ({
          committeeId,
          name,
          sortOrder: cleaned.indexOf(name) + 1,
        })),
      );
    }

    for (const [index, name] of cleaned.entries()) {
      await db
        .update(schema.committeeCountries)
        .set({ sortOrder: index + 1 })
        .where(
          and(
            eq(schema.committeeCountries.committeeId, committeeId),
            eq(schema.committeeCountries.name, name),
          ),
        );
    }

    revalidatePath("/dashboard/admin/committees");
    revalidatePath("/dashboard/admin/assignments");
    return { success: true, data: { count: cleaned.length } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to save countries",
    };
  }
}

export async function autoAssignConference(
  conference: Conference,
  notify = false,
): Promise<ActionResult<{ saved: number }>> {
  const boardResult = await getAssignmentBoard(conference);
  if (!boardResult.success) {
    return { success: false, error: boardResult.error };
  }

  const computed = runAssignmentAlgorithm(boardResult.data);
  const manual = boardResult.data.delegates.filter((d) => d.isManualOverride);

  return saveAssignments({
    conference,
    notify,
    assignments: [
      ...manual.map((d) => ({
        delegateId: d.id,
        committeeId: d.assignedCommitteeId,
        countryId: d.assignedCountryId,
        isManualOverride: true,
      })),
      ...computed
        .filter((row) => !manual.some((m) => m.id === row.delegateId))
        .map((row) => {
          const previous = boardResult.data.delegates.find(
            (d) => d.id === row.delegateId,
          );
          // Keep a country only when the delegate stays in the same committee.
          const keepsCountry =
            previous?.assignedCommitteeId === row.committeeId;
          return {
            delegateId: row.delegateId,
            committeeId: row.committeeId,
            countryId: keepsCountry ? (previous?.assignedCountryId ?? null) : null,
            isManualOverride: false,
          };
        }),
    ],
  });
}
