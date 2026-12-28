import { createHash, randomBytes } from "crypto";
import { appUrl } from "@/lib/app-url";

export function generateInviteToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("base64url");
  return {
    rawToken,
    tokenHash: hashInviteToken(rawToken),
  };
}

export function hashInviteToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export function buildInviteUrl(rawToken: string): string {
  return appUrl(`/register/invite/${rawToken}`);
}

export function defaultInviteExpiry(days = 14): Date {
  const expires = new Date();
  expires.setDate(expires.getDate() + days);
  return expires;
}
