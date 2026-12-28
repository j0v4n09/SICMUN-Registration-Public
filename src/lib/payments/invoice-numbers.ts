import { sql } from "drizzle-orm";
import { getDb } from "@/db";

/** Display form: SICMUN-00001 */
export function formatInvoiceNumber(sequence: number) {
  return `SICMUN-${String(sequence).padStart(5, "0")}`;
}

/**
 * Allocate the next sequential invoice number from Postgres.
 * Prefer omitting invoiceNumber on insert and letting the DB default assign it;
 * use this when you need the number before insert or for backfills.
 */
export async function allocateInvoiceNumber(): Promise<number> {
  const db = getDb();
  const rows = await db.execute<{ n: number }>(
    sql`SELECT nextval('payment_invoice_number_seq')::int AS n`,
  );
  const row = Array.isArray(rows)
    ? (rows[0] as { n: number } | undefined)
    : (rows as { rows?: Array<{ n: number }> }).rows?.[0];
  const n = Number(row?.n);
  if (!Number.isFinite(n) || n < 1) {
    throw new Error("Failed to allocate invoice number");
  }
  return n;
}
