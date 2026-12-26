import type { T_Account } from "../../../shared/types.ts";

declare module "fastify" {
  interface FastifyRequest {
    /** Set by the `authenticate` middleware, on the routes that use it. */
    account: T_Account;
  }
}
