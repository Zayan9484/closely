// Applies database migrations from supabase/migrations, in file-name order.
//
// Runs automatically before `npm run dev` and `npm start` (predev / prestart),
// and on demand with `npm run db:migrate`. Needs DATABASE_URL: the Supabase
// Postgres connection string (Project Settings → Database → Connection
// string). Without it, the runner skips with a warning so the server still
// starts.
//
// - Applied migrations are recorded in closely_meta.schema_migrations (a
//   schema the Supabase API doesn't expose), with a checksum of the file.
// - Each migration runs in its own transaction; a failure rolls it back and
//   stops the run (exit code 1).
// - A Postgres advisory lock keeps concurrent starts from racing.
// - Nothing secret is printed: no connection string, no SQL.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import postgres from "postgres";

const DIR = join(import.meta.dirname, "..", "supabase", "migrations");
const LOCK_KEY = 74_201_337; // arbitrary, stable

export type MigrationFile = { version: string; name: string; sql: string; checksum: string };

/** Migration files in order: NNNN_name.sql. */
export function readMigrations(dir = DIR): MigrationFile[] {
  return readdirSync(dir)
    .filter((f) => /^\d{4}_[\w-]+\.sql$/.test(f))
    .sort()
    .map((name) => {
      const sql = readFileSync(join(dir, name), "utf8");
      return { version: name.slice(0, 4), name, sql, checksum: createHash("sha256").update(sql.replace(/\r\n/g, "\n")).digest("hex") };
    });
}

/** Which files still need applying, and which applied files changed since. */
export function plan(files: MigrationFile[], applied: Map<string, string>) {
  return {
    pending: files.filter((f) => !applied.has(f.version)),
    changed: files.filter((f) => applied.has(f.version) && applied.get(f.version) !== f.checksum).map((f) => f.name),
  };
}

async function main() {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.warn("[migrate] DATABASE_URL is not set: skipping database migrations. Add it to .env.local to apply them automatically.");
    return;
  }

  const files = readMigrations();
  // prepare: false works with Supabase's transaction pooler as well as direct connections.
  const sql = postgres(url, { prepare: false, max: 1, onnotice: () => {}, connect_timeout: 15 });
  try {
    await sql`select pg_advisory_lock(${LOCK_KEY})`;
    await sql`create schema if not exists closely_meta`;
    await sql`
      create table if not exists closely_meta.schema_migrations (
        version    text primary key,
        name       text not null,
        checksum   text not null,
        applied_at timestamptz not null default now()
      )`;
    const rows = await sql<{ version: string; checksum: string }[]>`select version, checksum from closely_meta.schema_migrations`;
    const { pending, changed } = plan(files, new Map(rows.map((r) => [r.version, r.checksum])));

    for (const name of changed) console.warn(`[migrate] ${name} changed after it was applied; edits to applied migrations are not re-run. Add a new migration instead.`);
    if (!pending.length) {
      console.log(`[migrate] Database is up to date (${files.length} migrations).`);
      return;
    }
    for (const m of pending) {
      const started = Date.now();
      await sql.begin(async (tx) => {
        await tx.unsafe(m.sql);
        await tx`insert into closely_meta.schema_migrations (version, name, checksum) values (${m.version}, ${m.name}, ${m.checksum})`;
      });
      console.log(`[migrate] Applied ${m.name} (${Date.now() - started}ms)`);
    }
    console.log(`[migrate] Done: ${pending.length} applied, ${files.length} total.`);
  } finally {
    await sql`select pg_advisory_unlock(${LOCK_KEY})`.catch(() => {});
    await sql.end({ timeout: 5 });
  }
}

// Run only when executed directly (the unit tests import the helpers).
if (import.meta.filename === process.argv[1] || process.argv[1]?.endsWith("migrate.ts")) {
  main().catch((err) => {
    // Postgres errors carry a code and a message about the SQL, never the connection string.
    const e = err as { code?: string; message?: string };
    console.error(`[migrate] Failed${e.code ? ` (${e.code})` : ""}: ${String(e.message ?? "unknown error").split("\n")[0].slice(0, 200)}`);
    if ((e.code === "ENOTFOUND" || e.code === "ENETUNREACH") && /@db\.[^.]+\.supabase\.co\b/.test(process.env.DATABASE_URL ?? "")) {
      console.error(
        "[migrate] That is Supabase's direct connection, which is IPv6-only. Use the Session pooler string instead: dashboard → Connect → Session pooler."
      );
    }
    process.exit(1);
  });
}
