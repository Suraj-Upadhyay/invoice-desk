/**
 * Sends one payment three times at once to a running server, the way a browser repeats a request
 * when its connection drops, and prints what each copy was told.
 *
 * Usage: npm run send-three-copies [-- http://127.0.0.1:8080]
 */

import { C_IdempotencyKeyMeta, createIdempotencyKey } from "../../shared/idempotencyKey.ts";
import type { T_Desk } from "../../shared/types.ts";

const origin = process.argv[2] ?? "http://127.0.0.1:8080";
const json = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  origin,
};

const session = await fetch(`${origin}/api/session`, {
  method: "POST",
  headers: json,
  body: JSON.stringify({ accountId: "lotus" }),
});
const cookie = session.headers.getSetCookie()[0]!.split(";")[0]!;

async function readDesk() {
  const response = await fetch(`${origin}/api/desk`, { headers: { cookie } });
  const desk = (await response.json()) as T_Desk;
  const invoice = desk.invoices.find(({ number }) => number === 15)!;
  return { leftToPay: invoice.balanceRupees, aiActions: desk.usage.used };
}

const body = JSON.stringify({
  jsonrpc: "2.0",
  id: 1,
  method: "tools/call",
  params: {
    name: "record_payment",
    arguments: { invoiceNumber: 15, amountRupees: 100, method: "upi" },
    _meta: { [C_IdempotencyKeyMeta]: createIdempotencyKey() },
  },
});

console.log("Before:", await readDesk());
await Promise.all(
  [1, 2, 3].map(async (copy) => {
    const response = await fetch(`${origin}/api/accounts/lotus/mcp`, {
      method: "POST",
      headers: { ...json, cookie },
      body,
    });
    const line = (await response.text()).split("\n").find((text) => text.startsWith("data: "))!;
    console.log(`Copy ${copy}:`, JSON.parse(line.slice("data: ".length)).result.content[0].text);
  }),
);
console.log("After: ", await readDesk());
