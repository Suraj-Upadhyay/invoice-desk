import type { FastifyPluginAsync } from "fastify";
import type { Database } from "../database/index.ts";
import { AuthController } from "../domains/auth/auth.controller.ts";
import { AuthRepository } from "../domains/auth/auth.repository.ts";
import { authRouter } from "../domains/auth/auth.route.ts";
import { AuthService } from "../domains/auth/auth.service.ts";
import { DeskController } from "../domains/desk/desk.controller.ts";
import { deskRouter } from "../domains/desk/desk.route.ts";
import { InvoiceRepository } from "../domains/invoice/invoice.repository.ts";
import { InvoiceService } from "../domains/invoice/invoice.service.ts";
import { McpController } from "../domains/mcp/mcp.controller.ts";
import { mcpRouter } from "../domains/mcp/mcp.route.ts";
import { MeteringService } from "../domains/metering/metering.service.ts";
import { createAuthenticate } from "../middleware/auth.middleware.ts";

/** Builds the services and controllers once, and registers every route under `/api`. */
export function apiRouter(database: Database, secureCookie: boolean): FastifyPluginAsync {
  const authService = new AuthService(new AuthRepository(database));
  const invoiceService = new InvoiceService(new InvoiceRepository(database));
  const meteringService = new MeteringService(database);
  const authenticate = createAuthenticate(authService);

  return async (app) => {
    await app.register(authRouter(new AuthController(authService, secureCookie)));
    await app.register(
      deskRouter(new DeskController(invoiceService, meteringService), authenticate),
    );
    await app.register(mcpRouter(new McpController(meteringService), authenticate));
  };
}
