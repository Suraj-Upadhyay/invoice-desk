import type { FastifyRequest } from "fastify";
import { ApiError } from "../utility/error.util.ts";

const C_SafeMethods = new Set(["GET", "HEAD"]);

/**
 * The session travels in a cookie, which the browser also attaches to requests other sites make.
 * So a request that can change something must come from this site's own page.
 */
export async function requireOwnOrigin(request: FastifyRequest): Promise<void> {
  if (C_SafeMethods.has(request.method)) {
    return;
  }
  const { origin } = request.headers;
  if (!origin || !URL.canParse(origin) || new URL(origin).host !== request.host) {
    throw new ApiError("FOREIGN_ORIGIN");
  }
}
