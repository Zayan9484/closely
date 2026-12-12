import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

import { plan, readMigrations } from "../migrate";

test("migration files are read in order and non-migrations ignored", () => {
  const dir = mkdtempSync(join(tmpdir(), "mig-"));
  writeFileSync(join(dir, "0002_b.sql"), "select 2;");
  writeFileSync(join(dir, "0001_a.sql"), "select 1;");
  writeFileSync(join(dir, "README.md"), "not a migration");
  writeFileSync(join(dir, "draft.sql"), "select 0;");
  const files = readMigrations(dir);
  assert.deepEqual(files.map((f) => f.name), ["0001_a.sql", "0002_b.sql"]);
  assert.equal(files[0].version, "0001");
});

test("checksums ignore line endings", () => {
  const dir = mkdtempSync(join(tmpdir(), "mig-"));
  writeFileSync(join(dir, "0001_a.sql"), "select 1;\nselect 2;\n");
  const lf = readMigrations(dir)[0].checksum;
  writeFileSync(join(dir, "0001_a.sql"), "select 1;\r\nselect 2;\r\n");
  assert.equal(readMigrations(dir)[0].checksum, lf);
});

test("only unapplied migrations are pending; edited applied ones are flagged", () => {
  const files = [
    { version: "0001", name: "0001_a.sql", sql: "", checksum: "aaa" },
    { version: "0002", name: "0002_b.sql", sql: "", checksum: "bbb" },
    { version: "0003", name: "0003_c.sql", sql: "", checksum: "ccc" },
  ];
  const result = plan(files, new Map([["0001", "aaa"], ["0002", "zzz"]]));
  assert.deepEqual(result.pending.map((f) => f.name), ["0003_c.sql"]);
  assert.deepEqual(result.changed, ["0002_b.sql"]);
});

test("the repo's migrations are all picked up", () => {
  const names = readMigrations().map((f) => f.name);
  assert.ok(names.includes("0003_usage_events.sql"));
  assert.deepEqual(names, [...names].sort());
});
