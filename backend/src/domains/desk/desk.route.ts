import type { FastifyPluginAsync } from "fastify";
import type { T_Authenticate } from "../../middleware/auth.middleware.ts";
import type { DeskController } from "./desk.controller.ts";

export function deskRouter(
  deskController: DeskController,
  authenticate: T_Authenticate,
): FastifyPluginAsync {
  return async (app) => {
    app.get("/desk", { preHandler: authenticate }, deskController.read);
  };
}
