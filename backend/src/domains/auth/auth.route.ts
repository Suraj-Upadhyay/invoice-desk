import type { FastifyPluginAsync } from "fastify";
import type { AuthController } from "./auth.controller.ts";

export function authRouter(authController: AuthController): FastifyPluginAsync {
  return async (app) => {
    app.post("/session", authController.signIn);
    app.delete("/session", authController.signOut);
  };
}
