/** A real server on a real Postgres, in a schema of its own that is dropped at the end. DATABASE_URL names the database. */

import { randomBytes } from "node:crypto";
import type { AddressInfo } from "node:net";
import pg from "pg";
import { C_IdempotencyKeyMeta } from "../../shared/idempotencyKey.ts";
import { createApp } from "../src/app.ts";
import { C_Env } from "../src/config/env.ts";
import { Database } from "../src/database/index.ts";
import { runMigrations } from "../src/database/migrate.ts";
import { seedSampleAccounts } from "../src/database/seed.ts";
import type { T_ToolAnswer } from "../src/domains/metering/metering.types.ts";

export interface T_TestDesk {
  database: Database;
  origin: string;
  signIn: (accountId: string) => Promise<string>;
  call: (
    cookie: string,
    accountId: string,
    tool: string,
    args: object,
    key?: string,
  ) => Promise<T_ToolAnswer>;
  close: () => Promise<void>;
}

export async function openTestDesk(): Promise<T_TestDesk> {
  const schema = `test_${randomBytes(6).toString("hex")}`;
  const admin = new pg.Client({ connectionString: C_Env.databaseUrl });
  await admin.connect();
  await admin.query(`CREATE SCHEMA ${schema}`);
  const url = new URL(C_Env.databaseUrl);
  url.searchParams.set("options", `-c search_path=${schema}`);
  const database = new Database(url.href);
  await runMigrations(database);
  await seedSampleAccounts(database);
  const app = await createApp(database, { requestsPerMinute: 10_000 });
  await app.listen({ port: 0, host: "127.0.0.1" });
  const origin = `http://127.0.0.1:${(app.server.address() as AddressInfo).port}`;

  return {
    database,
    origin,
    async signIn(accountId) {
      const response = await fetch(`${origin}/api/session`, {
        method: "POST",
        headers: { "content-type": "application/json", origin },
        body: JSON.stringify({ accountId }),
      });
      return response.headers.getSetCookie()[0]!.split(";")[0]!;
    },
    // Sends the tool call as raw HTTP, so a test can repeat one key the way a browser repeats one request.
    async call(cookie, accountId, tool, args, key) {
      const response = await fetch(`${origin}/api/accounts/${accountId}/mcp`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          origin,
          cookie,
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "tools/call",
          params: {
            name: tool,
            arguments: args,
            _meta: key ? { [C_IdempotencyKeyMeta]: key } : {},
          },
        }),
      });
      const data = (await response.text()).split("\n").find((line) => line.startsWith("data: "));
      const { content, isError } = JSON.parse(data!.slice("data: ".length)).result;
      return { text: content[0].text, isError: isError === true };
    },
    async close() {
      await app.close();
      await database.close();
      await admin.query(`DROP SCHEMA ${schema} CASCADE`);
      await admin.end();
    },
  };
}
