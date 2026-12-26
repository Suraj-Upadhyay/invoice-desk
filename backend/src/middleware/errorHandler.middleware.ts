import type { FastifyError, FastifyReply, FastifyRequest } from "fastify";
import { ZodError } from "zod";
import { ApiError } from "../utility/error.util.ts";

function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }
  return new ApiError(error instanceof ZodError ? "INVALID_REQUEST" : "INTERNAL");
}

/** Turns any thrown error into a JSON answer. An unexpected one is logged and never described. */
export function handleError(
  error: FastifyError | ApiError | ZodError,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  // Fastify's own refusals: a body that is not JSON or is too large, and the rate limit.
  if ("statusCode" in error && error.statusCode !== undefined && error.statusCode < 500) {
    return reply.code(error.statusCode).send({ code: error.code, message: error.message });
  }
  const { status, code, message } = toApiError(error);
  if (code === "INTERNAL") {
    request.log.error({ err: error }, "request failed");
  }
  return reply.code(status).send({ code, message });
}
