import { readdir, readFile } from "node:fs/promises";
import type { Database } from "./index.ts";

const C_MigrationsDirectory = new URL("./migrations/", import.meta.url);
const C_MigrationLock = 7_310_001;

/**
 * Applies each file of `migrations/` once, in the order of its number. Several copies of the server
 * may start together, so the first one migrates while the others wait for its lock.
 */
export async function runMigrations(database: Database): Promise<void> {
  const files = (await readdir(C_MigrationsDirectory)).filter((file) => file.endsWith(".sql"));
  await database.transaction(async (tx) => {
    await tx.query("SELECT pg_advisory_xact_lock($1)", [C_MigrationLock]);
    await tx.query("CREATE TABLE IF NOT EXISTS schema_migrations (file text PRIMARY KEY)");
    const { rows } = await tx.query<{ file: string }>("SELECT file FROM schema_migrations");
    const applied = new Set(rows.map(({ file }) => file));
    for (const file of files.sort()) {
      if (!applied.has(file)) {
        await tx.query(await readFile(new URL(file, C_MigrationsDirectory), "utf8"));
        await tx.query("INSERT INTO schema_migrations (file) VALUES ($1)", [file]);
      }
    }
  });
}
