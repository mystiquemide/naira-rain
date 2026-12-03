import { join } from "node:path";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const migrationsFolder = join(process.cwd(), "drizzle");
let ready: Promise<Db> | undefined;

/**
 * Postgres when DATABASE_URL is set (Render), otherwise an embedded PGlite database in
 * .pglite so the app and worker run locally with nothing to install. Migrates once per process.
 */
export function getDb(): Promise<Db> {
  ready ??= open();
  return ready;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pool = new Pool({
      connectionString: url,
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined,
      max: 5,
    });
    const db = drizzlePg(pool, { schema });
    await migratePg(db, { migrationsFolder });
    return db;
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const client = new PGlite(process.env.PGLITE_DIR ?? "memory://");
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder });
  return db as unknown as Db;
}

export { schema };
