"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin route error:", error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg px-4 py-16">
      <div className="rounded-2xl border border-destructive/20 bg-destructive/5 p-8">
        <h1 className="text-xl font-semibold">Admin page failed to load</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          This is usually a database connection problem on the server
          (<code className="font-mono text-xs">DATABASE_URL</code>
          missing, wrong, or pool exhausted). Check the VPS app logs for the
          real error.
        </p>
        {error.digest ? (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            Digest: {error.digest}
          </p>
        ) : null}
        <Button className="mt-6" type="button" onClick={reset}>
          Try again
        </Button>
      </div>
    </div>
  );
}
