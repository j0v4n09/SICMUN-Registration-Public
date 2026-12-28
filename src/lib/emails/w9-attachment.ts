import { readFileSync } from "node:fs";
import { join } from "node:path";
import { W9_FORM_PATH } from "@/lib/payment-info";

let cachedW9: { filename: string; content: string } | null = null;

/** Resend attachment payload for the Example Organizer W-9 PDF. */
export function getW9Attachment() {
  if (!cachedW9) {
    const filePath = join(
      process.cwd(),
      "public",
      W9_FORM_PATH.replace(/^\//, ""),
    );
    cachedW9 = {
      filename: "Sample-W9.pdf",
      content: readFileSync(filePath).toString("base64"),
    };
  }
  return cachedW9;
}
