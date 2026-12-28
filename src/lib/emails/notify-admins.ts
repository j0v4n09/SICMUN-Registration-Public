import { and, eq } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { EMAIL_FROM, getResend } from "@/lib/resend";

/** Optional extra recipients (comma-separated). Prefer per-admin toggles in the dashboard. */
function getEnvNotifyEmails(): string[] {
  const raw =
    process.env.ADMIN_NOTIFY_EMAILS ??
    process.env.SAANVI_NOTIFY_EMAIL ??
    "";
  return [
    ...new Set(
      raw
        .split(/[,;]+/)
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean),
    ),
  ];
}

async function getOptedInAdminEmails(): Promise<string[]> {
  try {
    const db = getDb();
    const rows = await db
      .select({ email: schema.profiles.email })
      .from(schema.profiles)
      .where(
        and(
          eq(schema.profiles.role, "admin"),
          eq(schema.profiles.notifyOnRegistrations, true),
        ),
      );
    return rows
      .map((row) => row.email.trim().toLowerCase())
      .filter(Boolean);
  } catch (error) {
    console.error("Failed to load admin notification preferences:", error);
    return [];
  }
}

export async function getAdminNotifyEmails(): Promise<string[]> {
  const [optedIn, fromEnv] = await Promise.all([
    getOptedInAdminEmails(),
    Promise.resolve(getEnvNotifyEmails()),
  ]);
  return [...new Set([...optedIn, ...fromEnv])];
}

export async function notifyAdmins(options: {
  subject: string;
  html: string;
}) {
  const recipients = await getAdminNotifyEmails();
  if (recipients.length === 0) return;

  try {
    const resend = getResend();
    await resend.emails.send({
      from: EMAIL_FROM,
      to: recipients,
      subject: options.subject,
      html: options.html,
    });
  } catch (error) {
    console.error("Admin notification email failed:", error);
  }
}
