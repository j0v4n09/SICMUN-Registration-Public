import { NextResponse } from "next/server";
import { Webhook } from "standardwebhooks";
import {
  MagicLinkEmail,
  PasswordResetEmail,
  VerifyEmailEmail,
} from "@/emails";
import { EMAIL_FROM, getResend } from "@/lib/resend";

export const runtime = "nodejs";

type SendEmailHookPayload = {
  user: {
    email: string;
  };
  email_data: {
    token: string;
    token_hash: string;
    redirect_to: string;
    email_action_type: string;
    site_url: string;
  };
};

function buildVerifyUrl(payload: SendEmailHookPayload) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set");
  }
  const params = new URLSearchParams({
    token: payload.email_data.token_hash,
    type: payload.email_data.email_action_type,
    redirect_to: payload.email_data.redirect_to,
  });
  return `${supabaseUrl}/auth/v1/verify?${params.toString()}`;
}

function emailForAction(action: string, verifyUrl: string) {
  switch (action) {
    case "recovery":
      return {
        subject: "Reset your SICMUN password",
        html: PasswordResetEmail({ resetUrl: verifyUrl }),
      };
    case "magiclink":
    case "email":
      return {
        subject: "Sign in to SICMUN",
        html: MagicLinkEmail({ magicUrl: verifyUrl }),
      };
    case "signup":
    case "invite":
    case "email_change":
    default:
      return {
        subject: "Verify your SICMUN email",
        html: VerifyEmailEmail({ verifyUrl }),
      };
  }
}

/**
 * Supabase Auth "Send Email" hook, sent through Resend.
 * Configure in Supabase: Authentication > Hooks > Send Email
 * with this URL and hook secret in SEND_EMAIL_HOOK_SECRET.
 */
export async function POST(request: Request) {
  const hookSecret = process.env.SEND_EMAIL_HOOK_SECRET;
  if (!hookSecret) {
    return NextResponse.json(
      { error: "SEND_EMAIL_HOOK_SECRET is not configured" },
      { status: 500 },
    );
  }

  // Supabase secrets are often stored as `v1,whsec_...`
  const secret = hookSecret.replace(/^v1,/, "");

  const payload = await request.text();
  const headers = Object.fromEntries(request.headers);

  try {
    const wh = new Webhook(secret);
    const data = wh.verify(payload, headers) as SendEmailHookPayload;
    const verifyUrl = buildVerifyUrl(data);
    const email = emailForAction(data.email_data.email_action_type, verifyUrl);
    const resend = getResend();
    await resend.emails.send({
      from: EMAIL_FROM,
      to: data.user.email,
      subject: email.subject,
      html: email.html,
    });
    return NextResponse.json({});
  } catch (error) {
    console.error("Auth send-email hook failed:", error);
    return NextResponse.json(
      {
        error: {
          http_code: 500,
          message:
            error instanceof Error ? error.message : "Failed to send email",
        },
      },
      { status: 500 },
    );
  }
}
