import { createApp } from "./app.ts";
import { C_Env } from "./config/env.ts";
import { Database } from "./database/index.ts";
import { runMigrations } from "./database/migrate.ts";
import { seedSampleAccounts } from "./database/seed.ts";

const database = new Database(C_Env.databaseUrl);
await runMigrations(database);
await seedSampleAccounts(database);

const app = await createApp(database, {
  secureCookie: C_Env.secureCookie,
  trustProxy: C_Env.trustProxy,
  logger: true,
});
// The pool replaces an idle connection that breaks. Without a listener it would stop the process.
database.pool.on("error", (error) => app.log.error({ err: error }, "idle connection failed"));
await app.listen({ port: C_Env.port, host: C_Env.host });

/** Lets the calls that are running finish, then closes the database. */
async function shutDown(): Promise<void> {
  await app.close();
  await database.close();
}

process.once("SIGINT", () => void shutDown());
process.once("SIGTERM", () => void shutDown());
