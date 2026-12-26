import type { FastifyPluginAsync } from "fastify";
import type { Database } from "../../database/index.ts";

export function healthRouter(database: Database): FastifyPluginAsync {
  return async (app) => {
    app.get("/healthz", { config: { rateLimit: false } }, async () => {
      await database.query("SELECT 1");
      return { ok: true };
    });
  };
}
