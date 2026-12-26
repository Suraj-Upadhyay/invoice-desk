import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import staticFiles from "@fastify/static";
import fastify from "fastify";
import type { FastifyInstance } from "fastify";
import type { Database } from "./database/index.ts";
import { healthRouter } from "./domains/health/health.route.ts";
import { handleError } from "./middleware/errorHandler.middleware.ts";
import { requireOwnOrigin } from "./middleware/origin.middleware.ts";
import { apiRouter } from "./routes/index.ts";

const C_MaxBodyBytes = 16_384;
const C_RequestsPerMinute = 120;
const C_BuiltPage = fileURLToPath(new URL("../../dist", import.meta.url));

export interface T_AppOptions {
  secureCookie?: boolean;
  trustProxy?: boolean;
  requestsPerMinute?: number;
  logger?: boolean;
}

export async function createApp(
  database: Database,
  {
    secureCookie = false,
    trustProxy = false,
    requestsPerMinute = C_RequestsPerMinute,
    logger = false,
  }: T_AppOptions = {},
): Promise<FastifyInstance> {
  const app = fastify({ bodyLimit: C_MaxBodyBytes, trustProxy, logger });

  app.setErrorHandler(handleError);
  await app.register(cookie);
  await app.register(rateLimit, { max: requestsPerMinute, timeWindow: "1 minute" });
  app.addHook("onRequest", requireOwnOrigin);

  await app.register(healthRouter(database));
  await app.register(apiRouter(database, secureCookie), { prefix: "/api" });
  if (existsSync(C_BuiltPage)) {
    await app.register(staticFiles, { root: C_BuiltPage });
  }
  return app;
}
