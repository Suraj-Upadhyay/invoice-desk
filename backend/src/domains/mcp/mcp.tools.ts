import { randomUUID } from "node:crypto";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { C_IdempotencyKeyMeta } from "../../../../shared/idempotencyKey.ts";
import type { Transaction } from "../../database/index.ts";
import { InvoiceRepository } from "../invoice/invoice.repository.ts";
import {
  getInvoiceSchema,
  listInvoicesSchema,
  recordPaymentSchema,
} from "../invoice/invoice.schema.ts";
import { InvoiceService } from "../invoice/invoice.service.ts";
import type { MeteringService } from "../metering/metering.service.ts";
import type { T_ToolAnswer, T_ToolRun } from "../metering/metering.types.ts";

const C_ReadOnly = { readOnlyHint: true, openWorldHint: false };
const C_WritesOnce = {
  readOnlyHint: false,
  destructiveHint: false,
  idempotentHint: false,
  openWorldHint: false,
};
const C_MaxKeyLength = 200;

type T_CallMeta = Record<string, unknown> | undefined;

function readIdempotencyKey(meta: T_CallMeta): string | null {
  const key = meta?.[C_IdempotencyKeyMeta];
  const isUsable = typeof key === "string" && key.length > 0 && key.length <= C_MaxKeyLength;
  return isUsable ? key : null;
}

function toToolResult({ text, isError }: T_ToolAnswer) {
  return { content: [{ type: "text" as const, text }], isError };
}

const invoicesIn = (tx: Transaction) => new InvoiceService(new InvoiceRepository(tx));

/**
 * The tools the visitor's AI can call, for one signed in account. The account comes from the
 * session and is never an argument, so nothing written in the chat can reach another account.
 */
export function createToolServer(accountId: string, meteringService: MeteringService): McpServer {
  const server = new McpServer({ name: "invoice-desk", version: "0.1.0" });

  async function runTool(
    tool: string,
    idempotencyKey: string,
    args: Record<string, unknown>,
    run: T_ToolRun,
  ) {
    return toToolResult(
      await meteringService.runOnce({ accountId, idempotencyKey, tool, args }, run),
    );
  }

  server.registerTool(
    "list_invoices",
    {
      title: "List invoices",
      description:
        "List this account's invoices as JSON, the earliest due date first, at most 25. Send " +
        "only the filters the visitor named. With no match the answer is [], and a relaxed " +
        "filter is the next try.",
      inputSchema: listInvoicesSchema,
      annotations: C_ReadOnly,
    },
    (args, { _meta }) =>
      runTool("list_invoices", readIdempotencyKey(_meta) ?? randomUUID(), args, (tx) =>
        invoicesIn(tx).list(accountId, args),
      ),
  );

  server.registerTool(
    "get_invoice",
    {
      title: "Get one invoice",
      description:
        "Get one invoice by its number, with the amount, what was paid and the balance, as JSON.",
      inputSchema: getInvoiceSchema,
      annotations: C_ReadOnly,
    },
    (args, { _meta }) =>
      runTool("get_invoice", readIdempotencyKey(_meta) ?? randomUUID(), args, (tx) =>
        invoicesIn(tx).get(accountId, args.number),
      ),
  );

  server.registerTool(
    "record_payment",
    {
      title: "Record a payment",
      description:
        "Record money received against one invoice. Call it only when the visitor asks, with the " +
        "amount they gave. It moves no money. A payment above the balance is refused. If a call " +
        "was interrupted, read the invoice before trying again.",
      inputSchema: recordPaymentSchema,
      annotations: C_WritesOnce,
    },
    (args, { _meta }) => {
      const idempotencyKey = readIdempotencyKey(_meta);
      // Without a key a repeat could not be told from a new payment, so nothing is written.
      if (idempotencyKey === null) {
        return toToolResult({
          text: "This call came without an idempotency key. Nothing was recorded.",
          isError: true,
        });
      }
      return runTool("record_payment", idempotencyKey, args, (tx, callId) =>
        invoicesIn(tx).recordPayment(accountId, callId, args),
      );
    },
  );

  return server;
}
