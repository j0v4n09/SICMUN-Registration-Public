import Link from "next/link";
import { FilePdf } from "@phosphor-icons/react";
import {
  CASH_NOT_ACCEPTED,
  CHECK_PAYEE,
  CHECK_RECEIVED_NOTE,
  W9_FORM_PATH,
} from "@/lib/payment-info";
import { cn } from "@/lib/utils";

type CheckPaymentInstructionsProps = {
  className?: string;
  showW9?: boolean;
  memoHint?: string;
};

export function CheckPaymentInstructions({
  className,
  showW9 = true,
  memoHint = "Include your school or delegate name and conference on the memo line.",
}: CheckPaymentInstructionsProps) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border/70 bg-muted/20 p-4 text-sm",
        className,
      )}
    >
      <p className="font-medium text-foreground">Pay by check</p>
      <p className="mt-2 text-muted-foreground">
        Make checks payable to and mail to:
      </p>
      <address className="mt-2 not-italic leading-relaxed text-foreground">
        {CHECK_PAYEE.name}
        <br />
        {CHECK_PAYEE.street}
        <br />
        {CHECK_PAYEE.cityStateZip}
      </address>
      <p className="mt-3 text-muted-foreground">{memoHint}</p>
      <p className="mt-3 rounded-xl border border-amber-500/25 bg-amber-500/10 px-3 py-2 text-amber-900 dark:text-amber-200">
        {CASH_NOT_ACCEPTED}
      </p>
      <p className="mt-3 text-muted-foreground">{CHECK_RECEIVED_NOTE}</p>
      {showW9 ? (
        <Link
          href={W9_FORM_PATH}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-2 font-medium text-primary hover:underline"
        >
          <FilePdf weight="duotone" className="h-4 w-4" />
          Download W-9 (PDF)
        </Link>
      ) : null}
    </div>
  );
}

export function W9DownloadLink({ className }: { className?: string }) {
  return (
    <Link
      href={W9_FORM_PATH}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-2 text-sm font-medium text-primary hover:underline",
        className,
      )}
    >
      <FilePdf weight="duotone" className="h-4 w-4" />
      W-9 form (PDF)
    </Link>
  );
}
