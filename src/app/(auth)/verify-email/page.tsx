import type { Metadata } from "next";
import { VerifyEmailCard } from "@/features/auth/components/verify-email-card";

export const metadata: Metadata = {
  title: "Verify Email",
};

export default function VerifyEmailPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <VerifyEmailCard />
    </div>
  );
}
