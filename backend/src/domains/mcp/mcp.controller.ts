import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { FastifyReply, FastifyRequest } from "fastify";
import { ApiError } from "../../utility/error.util.ts";
import type { MeteringService } from "../metering/metering.service.ts";
import { createToolServer } from "./mcp.tools.ts";

export interface T_McpRoute {
  Params: { accountId: string };
}

export class McpController {
  private readonly meteringService: MeteringService;

  constructor(meteringService: MeteringService) {
    this.meteringService = meteringService;
  }

  /**
   * The address names the account its page was opened for. A tab left open on one account, after
   * another tab signed in to a second one, is refused instead of writing to the second.
   */
  callTools = async (request: FastifyRequest<T_McpRoute>, reply: FastifyReply) => {
    if (request.account.id !== request.params.accountId) {
      throw new ApiError("WRONG_ACCOUNT");
    }

    // Each request gets its own server and transport, so any copy of this process can answer it.
    const server = createToolServer(request.account.id, this.meteringService);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    await server.connect(transport);

    reply.hijack();
    reply.raw.on("close", () => void server.close());
    await transport.handleRequest(request.raw, reply.raw, request.body);
  };

  refuseMethod = async (_request: FastifyRequest, reply: FastifyReply) => {
    reply.header("Allow", "POST");
    throw new ApiError("METHOD_NOT_ALLOWED");
  };
}
