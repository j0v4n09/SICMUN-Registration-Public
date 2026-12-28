"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { requireCurrentUser } from "@/lib/supabase/server";
import {
  buildInviteUrl,
  defaultInviteExpiry,
  generateInviteToken,
  hashInviteToken,
} from "@/lib/invites/tokens";
import { getResend, EMAIL_FROM } from "@/lib/resend";
import { InvitationEmail } from "@/emails";
import { conferenceLabel, type Conference } from "@/lib/conferences";
import { formatDate } from "@/lib/utils";
import {
  bulkInviteSchema,
  createInviteSchema,
  parseCsvEmails,
  type BulkInviteInput,
  type CreateInviteInput,
} from "@/lib/validations/registration";
import type { ActionResult } from "@/lib/action-result";

export type InvitePreview = {
  schoolId: string;
  schoolName: string;
  conference: Conference;
  conferenceLabel: string;
  assignedEmail: string | null;
  expiresAt: Date;
  status: "active" | "used" | "expired" | "revoked";
};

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

export async function createInvite(
  schoolId: string,
  input: CreateInviteInput,
): Promise<ActionResult<{ inviteUrl: string; inviteId: string }>> {
  try {
    const user = await requireUser();
    const parsed = createInviteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid invite details",
      };
    }

    const school = await requireSponsorSchool(schoolId, user.id);
    const { rawToken, tokenHash } = generateInviteToken();
    const expiresAt = defaultInviteExpiry(parsed.data.expiresInDays);
    const assignedEmail = parsed.data.assignedEmail
      ? parsed.data.assignedEmail.toLowerCase()
      : null;

    const db = getDb();
    const [invite] = await db
      .insert(schema.inviteTokens)
      .values({
        schoolId: school.id,
        tokenHash,
        assignedEmail,
        status: "active",
        expiresAt,
        createdBy: user.id,
      })
      .returning({ id: schema.inviteTokens.id });

    if (!invite) {
      return { success: false, error: "Failed to create invitation" };
    }

    const inviteUrl = buildInviteUrl(rawToken);

    if (assignedEmail) {
      try {
        const resend = getResend();
        await resend.emails.send({
          from: EMAIL_FROM,
          to: assignedEmail,
          subject: `You're invited to ${school.name} at ${conferenceLabel(school.conference)}`,
          html: InvitationEmail({
            schoolName: school.name,
            inviteUrl,
            expiresAt: formatDate(expiresAt),
          }),
        });
      } catch (emailError) {
        console.error("Invite email failed:", emailError);
      }
    }

    revalidatePath("/dashboard/sponsor");
    return { success: true, data: { inviteUrl, inviteId: invite.id } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create invite",
    };
  }
}

export async function createBulkInvites(
  schoolId: string,
  input: BulkInviteInput,
): Promise<ActionResult<{ created: number; inviteUrls: string[] }>> {
  try {
    const user = await requireUser();
    const parsed = bulkInviteSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.errors[0]?.message ?? "Invalid bulk invite data",
      };
    }

    const school = await requireSponsorSchool(schoolId, user.id);
    const db = getDb();
    const inviteUrls: string[] = [];
    let created = 0;

    for (const email of parsed.data.emails) {
      const { rawToken, tokenHash } = generateInviteToken();
      const expiresAt = defaultInviteExpiry(parsed.data.expiresInDays);

      await db.insert(schema.inviteTokens).values({
        schoolId: school.id,
        tokenHash,
        assignedEmail: email.toLowerCase(),
        status: "active",
        expiresAt,
        createdBy: user.id,
      });

      const inviteUrl = buildInviteUrl(rawToken);
      inviteUrls.push(inviteUrl);
      created += 1;

      try {
        const resend = getResend();
        await resend.emails.send({
          from: EMAIL_FROM,
          to: email,
          subject: `You're invited to ${school.name} at ${conferenceLabel(school.conference)}`,
          html: InvitationEmail({
            schoolName: school.name,
            inviteUrl,
            expiresAt: formatDate(expiresAt),
          }),
        });
      } catch (emailError) {
        console.error(`Invite email failed for ${email}:`, emailError);
      }
    }

    revalidatePath("/dashboard/sponsor");
    return { success: true, data: { created, inviteUrls } };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to create bulk invites",
    };
  }
}

export async function createBulkInvitesFromCsv(
  schoolId: string,
  csvText: string,
  expiresInDays = 14,
): Promise<ActionResult<{ created: number; inviteUrls: string[] }>> {
  const emails = parseCsvEmails(csvText);
  const invalid = emails.filter(
    (email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email),
  );

  if (emails.length === 0) {
    return { success: false, error: "No emails found in CSV" };
  }

  if (invalid.length > 0) {
    return {
      success: false,
      error: `Invalid emails: ${invalid.slice(0, 3).join(", ")}`,
    };
  }

  return createBulkInvites(schoolId, { emails, expiresInDays });
}

export async function revokeInvite(
  inviteId: string,
): Promise<ActionResult> {
  try {
    const user = await requireUser();
    const db = getDb();

    const [invite] = await db
      .select({
        id: schema.inviteTokens.id,
        schoolId: schema.inviteTokens.schoolId,
        status: schema.inviteTokens.status,
      })
      .from(schema.inviteTokens)
      .where(eq(schema.inviteTokens.id, inviteId))
      .limit(1);

    if (!invite) {
      return { success: false, error: "Invitation not found" };
    }

    await requireSponsorSchool(invite.schoolId, user.id);

    if (invite.status !== "active") {
      return { success: false, error: "Only active invitations can be revoked" };
    }

    await db
      .update(schema.inviteTokens)
      .set({ status: "revoked" })
      .where(eq(schema.inviteTokens.id, inviteId));

    revalidatePath("/dashboard/sponsor");
    return { success: true, data: undefined };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to revoke invite",
    };
  }
}

export async function previewInvite(
  rawToken: string,
): Promise<ActionResult<InvitePreview>> {
  try {
    const db = getDb();
    const tokenHash = hashInviteToken(rawToken);

    const [row] = await db
      .select({
        schoolId: schema.schools.id,
        schoolName: schema.schools.name,
        conference: schema.schools.conference,
        assignedEmail: schema.inviteTokens.assignedEmail,
        expiresAt: schema.inviteTokens.expiresAt,
        status: schema.inviteTokens.status,
      })
      .from(schema.inviteTokens)
      .innerJoin(
        schema.schools,
        eq(schema.inviteTokens.schoolId, schema.schools.id),
      )
      .where(eq(schema.inviteTokens.tokenHash, tokenHash))
      .limit(1);

    if (!row) {
      return { success: false, error: "Invitation not found" };
    }

    let status = row.status;
    if (status === "active" && new Date(row.expiresAt) < new Date()) {
      status = "expired";
      await db
        .update(schema.inviteTokens)
        .set({ status: "expired" })
        .where(eq(schema.inviteTokens.tokenHash, tokenHash));
    }

    return {
      success: true,
      data: {
        schoolId: row.schoolId,
        schoolName: row.schoolName,
        conference: row.conference,
        conferenceLabel: conferenceLabel(row.conference),
        assignedEmail: row.assignedEmail,
        expiresAt: row.expiresAt,
        status,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to load invitation",
    };
  }
}

export async function consumeInviteToken(params: {
  rawToken: string;
  profileId: string;
  email: string;
}): Promise<
  ActionResult<{
    inviteId: string;
    schoolId: string;
    schoolName: string;
    conference: Conference;
  }>
> {
  try {
    const db = getDb();
    const tokenHash = hashInviteToken(params.rawToken);

    const [invite] = await db
      .select({
        id: schema.inviteTokens.id,
        schoolId: schema.inviteTokens.schoolId,
        assignedEmail: schema.inviteTokens.assignedEmail,
        status: schema.inviteTokens.status,
        expiresAt: schema.inviteTokens.expiresAt,
        schoolName: schema.schools.name,
        conference: schema.schools.conference,
      })
      .from(schema.inviteTokens)
      .innerJoin(
        schema.schools,
        eq(schema.inviteTokens.schoolId, schema.schools.id),
      )
      .where(eq(schema.inviteTokens.tokenHash, tokenHash))
      .limit(1);

    if (!invite) {
      return { success: false, error: "Invitation not found" };
    }

    if (invite.status === "used") {
      return { success: false, error: "This invitation has already been used" };
    }

    if (invite.status === "revoked") {
      return { success: false, error: "This invitation was revoked" };
    }

    if (new Date(invite.expiresAt) < new Date()) {
      await db
        .update(schema.inviteTokens)
        .set({ status: "expired" })
        .where(eq(schema.inviteTokens.id, invite.id));
      return { success: false, error: "This invitation has expired" };
    }

    if (
      invite.assignedEmail &&
      invite.assignedEmail.toLowerCase() !== params.email.toLowerCase()
    ) {
      return {
        success: false,
        error: `This invitation is assigned to ${invite.assignedEmail}`,
      };
    }

    await db
      .update(schema.inviteTokens)
      .set({
        status: "used",
        usedAt: new Date(),
        usedByProfileId: params.profileId,
      })
      .where(
        and(
          eq(schema.inviteTokens.id, invite.id),
          eq(schema.inviteTokens.status, "active"),
        ),
      );

    return {
      success: true,
      data: {
        inviteId: invite.id,
        schoolId: invite.schoolId,
        schoolName: invite.schoolName,
        conference: invite.conference,
      },
    };
  } catch (error) {
    return {
      success: false,
      error:
        error instanceof Error ? error.message : "Failed to accept invitation",
    };
  }
}
