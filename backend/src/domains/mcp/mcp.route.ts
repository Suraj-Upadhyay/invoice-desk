import type { FastifyPluginAsync } from "fastify";
import type { T_Authenticate } from "../../middleware/auth.middleware.ts";
import type { McpController, T_McpRoute } from "./mcp.controller.ts";

const C_McpPath = "/accounts/:accountId/mcp";

export function mcpRouter(
  mcpController: McpController,
  authenticate: T_Authenticate,
): FastifyPluginAsync {
  return async (app) => {
    app.post<T_McpRoute>(C_McpPath, { preHandler: authenticate }, mcpController.callTools);
    app.get(C_McpPath, mcpController.refuseMethod);
    app.delete(C_McpPath, mcpController.refuseMethod);
  };
}
