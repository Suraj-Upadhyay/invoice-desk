import type { FastifyRequest } from "fastify";
import { C_SessionCookie } from "../domains/auth/auth.constants.ts";
import type { AuthService } from "../domains/auth/auth.service.ts";

export type T_Authenticate = (request: FastifyRequest) => Promise<void>;

/** Puts the signed in account on the request, or answers 401. */
export function createAuthenticate(authService: AuthService): T_Authenticate {
  return async (request) => {
    request.account = await authService.authenticate(request.cookies[C_SessionCookie]);
  };
}
