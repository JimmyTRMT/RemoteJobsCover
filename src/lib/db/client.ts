import "server-only";
import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;

declare global {
  // Survives Next.js hot reloads in dev.
  var __jobsDb: Promise<DB> | undefined;
}

/** Idempotent DDL. Run by PGlite on creation and by the ingest (not on every serverless cold start). */
export async function ensureSchema(db: DB, ddl = schema.SCHEMA_DDL): Promise<void> {
  for (const stmt of ddl.split(";").map((s) => s.trim()).filter(Boolean)) {
    await db.execute(sql.raw(stmt));
  }
}

async function create(): Promise<DB> {
  const url = process.env.DATABASE_URL;
  if (!url && process.env.VERCEL) throw new Error("DATABASE_URL required in production");
  let db: DB;
  if (url) {
    // Production: any PostgreSQL (Neon, Supabase, RDS...). TLS required unless local.
    const { default: postgres } = await import("postgres");
    const { drizzle } = await import("drizzle-orm/postgres-js");
    const isLocal = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
    const client = postgres(url, { max: process.env.VERCEL ? 1 : 5, ssl: isLocal ? false : "verify-full", prepare: false });
    db = drizzle(client, { schema }) as unknown as DB;
    // New columns must exist before the first search, even if the ingest has not run since the deploy.
    await ensureSchema(db, schema.MIGRATIONS_DDL);
  } else {
    // Development: embedded PostgreSQL (PGlite) stored in ./.data
    const { PGlite } = await import("@electric-sql/pglite");
    const { drizzle } = await import("drizzle-orm/pglite");
    const { mkdirSync } = await import("node:fs");
    const dir = process.env.PGLITE_DIR ?? "./.data/pglite";
    mkdirSync(dir, { recursive: true });
    const client = new PGlite(dir);
    db = drizzle(client, { schema }) as unknown as DB;
    await ensureSchema(db);
  }
  return db;
}

export function getDb(): Promise<DB> {
  globalThis.__jobsDb ??= create().catch((e) => {
    globalThis.__jobsDb = undefined;
    throw e;
  });
  return globalThis.__jobsDb;
}
