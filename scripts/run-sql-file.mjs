/**
 * Applies a single .sql file to the database in DATABASE_URL.
 * Usage: node scripts/run-sql-file.mjs supabase/migrations/007_update_registration_fees.sql
 */
import fs from "node:fs";
import path from "node:path";
import postgres from "postgres";

const target = process.argv[2];
if (!target) {
  console.error("Usage: node scripts/run-sql-file.mjs <path-to-sql-file>");
  process.exit(1);
}

function readEnvLocal() {
  const file = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return {};
  return Object.fromEntries(
    fs
      .readFileSync(file, "utf8")
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const index = line.indexOf("=");
        const key = line.slice(0, index).trim();
        const value = line
          .slice(index + 1)
          .trim()
          .replace(/^["']|["']$/g, "");
        return [key, value];
      }),
  );
}

const connectionString =
  process.env.DATABASE_URL ?? readEnvLocal().DATABASE_URL;

if (!connectionString) {
  console.error("DATABASE_URL is not set in the environment or .env.local");
  process.exit(1);
}

const sqlText = fs.readFileSync(path.resolve(process.cwd(), target), "utf8");
const sql = postgres(connectionString, { prepare: false, max: 1 });

try {
  await sql.unsafe(sqlText);
  console.log(`Applied ${target}`);
} catch (error) {
  console.error("Migration failed:", error.message);
  process.exitCode = 1;
} finally {
  await sql.end();
}
