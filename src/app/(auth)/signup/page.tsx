import type { Metadata } from "next";
import { BackHomeLink } from "@/components/layout/back-home-link";
import { SignUpForm } from "@/features/auth/components/signup-form";

export const metadata: Metadata = {
  title: "Create Account",
};

export default function SignUpPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-12">
      <SignUpForm />
      <p className="mt-8 text-center text-sm text-muted-foreground">
        <BackHomeLink />
      </p>
    </div>
  );
}
