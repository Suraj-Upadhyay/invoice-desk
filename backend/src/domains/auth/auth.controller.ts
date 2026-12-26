import type { FastifyReply, FastifyRequest } from "fastify";
import { C_SessionCookie, C_SessionSeconds } from "./auth.constants.ts";
import { signInSchema } from "./auth.schema.ts";
import type { AuthService } from "./auth.service.ts";

export class AuthController {
  private readonly authService: AuthService;
  private readonly secureCookie: boolean;

  constructor(authService: AuthService, secureCookie: boolean) {
    this.authService = authService;
    this.secureCookie = secureCookie;
  }

  signIn = async (request: FastifyRequest, reply: FastifyReply) => {
    const { accountId } = signInSchema.parse(request.body);
    const token = await this.authService.signIn(accountId);
    return reply
      .setCookie(C_SessionCookie, token, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: this.secureCookie,
        maxAge: C_SessionSeconds,
      })
      .code(204)
      .send();
  };

  signOut = async (request: FastifyRequest, reply: FastifyReply) => {
    await this.authService.signOut(request.cookies[C_SessionCookie]);
    return reply.clearCookie(C_SessionCookie, { path: "/" }).code(204).send();
  };
}
