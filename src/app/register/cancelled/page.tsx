import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Checkout Cancelled",
};

export default function RegistrationCancelledPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg panel overflow-hidden">
        <div className="panel p-8 text-center sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-warning/15 text-warning">
            <svg viewBox="0 0 24 24" className="h-7 w-7" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
              <path
                d="M12 8v5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <circle cx="12" cy="16" r="0.9" fill="currentColor" />
            </svg>
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight">
            Checkout cancelled
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            No charge was made. Your registration draft is saved — resume whenever
            you are ready to complete payment.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild>
              <Link href="/register?path=independent">Resume registration</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/dashboard/delegate">Dashboard</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
