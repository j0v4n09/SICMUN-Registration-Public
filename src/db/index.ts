import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

type DbGlobal = {
  postgresClient?: ReturnType<typeof postgres>;
  dbInstance?: PostgresJsDatabase<typeof schema>;
};

const globalForDb = globalThis as typeof globalThis & {
  __sicmunDb?: DbGlobal;
};

function getDbGlobal(): DbGlobal {
  if (!globalForDb.__sicmunDb) {
    globalForDb.__sicmunDb = {};
  }
  return globalForDb.__sicmunDb;
}

/**
 * Shared Drizzle client. Uses globalThis so Next.js HMR does not leak
 * postgres.js pools (a common cause of Supabase "connection slots" errors).
 */
export function getDb(): PostgresJsDatabase<typeof schema> {
  const store = getDbGlobal();

  if (!store.dbInstance) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL environment variable is not set");
    }

    // One connection is right for local dev, where HMR spawns many server
    // modules against a small direct-connection limit. It is wrong on Vercel:
    // a single instance serves many concurrent invocations, so a pool of one
    // serializes every query behind the others and requests hit the function
    // timeout. Production talks to the Supabase transaction pooler, which is
    // built to absorb a wider pool.
    const poolMax = Number(
      process.env.DATABASE_POOL_MAX ??
        (process.env.NODE_ENV === "production" ? 10 : 1),
    );

    store.postgresClient =
      store.postgresClient ??
      postgres(connectionString, {
        prepare: false,
        max: Number.isFinite(poolMax) && poolMax > 0 ? poolMax : 1,
        idle_timeout: 20,
        max_lifetime: 60 * 5,
        connect_timeout: 10,
      });

    store.dbInstance = drizzle(store.postgresClient, { schema });
  }

  return store.dbInstance;
}

export type Database = PostgresJsDatabase<typeof schema>;
export { schema };
