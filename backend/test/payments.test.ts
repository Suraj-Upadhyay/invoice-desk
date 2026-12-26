import assert from "node:assert/strict";
import { after, before, beforeEach, test } from "node:test";
import { McpToolSource } from "@tensorpass/aiconnect";
import { createIdempotencyKey, withIdempotencyKey } from "../../shared/idempotencyKey.ts";
import type { T_Invoice } from "../../shared/types.ts";
import type { Transaction, T_Queryable } from "../src/database/index.ts";
import { InvoiceRepository } from "../src/domains/invoice/invoice.repository.ts";
import { InvoiceService } from "../src/domains/invoice/invoice.service.ts";
import type { T_NewPayment } from "../src/domains/invoice/invoice.types.ts";
import { MeteringService } from "../src/domains/metering/metering.service.ts";
import type { T_ToolAnswer } from "../src/domains/metering/metering.types.ts";
import { openTestDesk } from "./testDesk.ts";
import type { T_TestDesk } from "./testDesk.ts";

/** Invoice 14 of the sample account has ₹12,000 left to pay. */
const C_Payment: T_NewPayment = { invoiceNumber: 14, amountRupees: 5_000, method: "upi" };

let desk: T_TestDesk;
let lotus: string;

before(async () => {
  desk = await openTestDesk();
  lotus = await desk.signIn("lotus");
});

after(() => desk.close());

beforeEach(async () => {
  await desk.database.query("TRUNCATE payments, tool_calls, monthly_usage");
  await setMonthlyLimit(200);
});

const invoicesIn = (db: T_Queryable) => new InvoiceService(new InvoiceRepository(db));
const succeeded = (answers: T_ToolAnswer[]) => answers.filter(({ isError }) => !isError).length;
const invoiceIn = ({ text }: T_ToolAnswer): T_Invoice => JSON.parse(text).invoice;

function pay(change: Partial<T_NewPayment> = {}, key = createIdempotencyKey()) {
  return desk.call(lotus, "lotus", "record_payment", { ...C_Payment, ...change }, key);
}

async function setMonthlyLimit(limit: number) {
  await desk.database.query("UPDATE accounts SET monthly_call_limit = $1", [limit]);
}

async function countPayments() {
  const { rows } = await desk.database.query<{ count: number }>("SELECT count(*) FROM payments");
  return rows[0]!.count;
}

async function countMeteredCalls() {
  const { used } = await new MeteringService(desk.database).readUsage("lotus");
  return used;
}

test("ten copies sent at once record one payment, count once and get one answer", async () => {
  const key = createIdempotencyKey();
  const answers = await Promise.all(Array.from({ length: 10 }, () => pay({}, key)));

  assert.equal(await countPayments(), 1);
  assert.equal(await countMeteredCalls(), 1);
  assert.equal(new Set(answers.map(({ text }) => text)).size, 1);
  assert.equal(invoiceIn(answers[0]!).balanceRupees, 7_000);
});

test("a late copy gets the first answer, even after the balance moved on", async () => {
  const key = createIdempotencyKey();
  const first = await pay({}, key);
  await pay();

  assert.deepEqual(await pay({}, key), first);
  assert.equal(await countPayments(), 2);
});

test("two requests for the same payment are two payments, since each has its own key", async () => {
  await pay();
  assert.equal(invoiceIn(await pay()).balanceRupees, 2_000);
});

test("a key used again for another amount is refused and writes nothing", async () => {
  const key = createIdempotencyKey();
  await pay({}, key);
  const second = await pay({ amountRupees: 1 }, key);

  assert.equal(second.isError, true);
  assert.match(second.text, /already used/);
  assert.equal(await countPayments(), 1);
});

test("a payment with no key is refused", async () => {
  const answer = await desk.call(lotus, "lotus", "record_payment", C_Payment);

  assert.equal(answer.isError, true);
  assert.equal(await countPayments(), 0);
});

test("different payments sent at once never pay more than the balance", async () => {
  const answers = await Promise.all(Array.from({ length: 6 }, () => pay()));

  assert.equal(succeeded(answers), 2);
  assert.equal((await invoicesIn(desk.database).get("lotus", 14)).balanceRupees, 2_000);
});

test("paise add up exactly", async () => {
  // Invoice 13 is for ₹7,250.50.
  await pay({ invoiceNumber: 13, amountRupees: 0.1 });
  await pay({ invoiceNumber: 13, amountRupees: 0.2 });
  const last = invoiceIn(await pay({ invoiceNumber: 13, amountRupees: 7_250.2 }));

  assert.equal(last.balanceRupees, 0);
  assert.equal(last.status, "paid");
});

test("an amount with a third decimal is refused", async () => {
  assert.equal((await pay({ amountRupees: 1.005 })).isError, true);
  assert.equal(await countPayments(), 0);
});

test("calls sent at once stop exactly at the limit, and a refused one can run later", async () => {
  const list = (key: string) => desk.call(lotus, "lotus", "list_invoices", {}, key);
  const keys = Array.from({ length: 8 }, createIdempotencyKey);

  await setMonthlyLimit(3);
  const answers = await Promise.all(keys.map(list));
  assert.equal(succeeded(answers), 3);
  assert.equal(await countMeteredCalls(), 3);

  await setMonthlyLimit(200);
  const refusedKey = keys[answers.findIndex(({ isError }) => isError)]!;
  assert.equal((await list(refusedKey)).isError, false);
});

test("a limit of zero lets no call through", async () => {
  await setMonthlyLimit(0);

  assert.equal((await pay()).isError, true);
  assert.equal(await countPayments(), 0);
});

test("a failure after the payment was written undoes everything, and the key works again", async () => {
  const metering = new MeteringService(desk.database);
  const call = {
    accountId: "lotus",
    idempotencyKey: createIdempotencyKey(),
    tool: "record_payment",
    args: { ...C_Payment },
  };
  const record = (tx: Transaction, callId: number) =>
    invoicesIn(tx).recordPayment("lotus", callId, C_Payment);

  const interrupted = metering.runOnce(call, async (tx, callId) => {
    await record(tx, callId);
    throw new Error("the server stopped here");
  });
  await assert.rejects(interrupted, /the server stopped here/);
  assert.equal(await countPayments(), 0);
  assert.equal(await countMeteredCalls(), 0);

  assert.equal((await metering.runOnce(call, record)).isError, false);
  assert.equal(await countPayments(), 1);
  assert.equal(await countMeteredCalls(), 1);
});

test("one account cannot read or pay another account's invoice", async () => {
  const harbour = await desk.signIn("harbour");
  const callAsHarbour = (tool: string, args: object) =>
    desk.call(harbour, "harbour", tool, args, createIdempotencyKey());

  // Only the first account has an invoice 14.
  assert.match((await callAsHarbour("get_invoice", { number: 14 })).text, /no invoice 14/);
  assert.equal((await callAsHarbour("record_payment", C_Payment)).isError, true);

  // Both accounts have an invoice 11. Paying one leaves the other as it was.
  await callAsHarbour("record_payment", { ...C_Payment, invoiceNumber: 11 });
  assert.equal((await invoicesIn(desk.database).get("harbour", 11)).paidRupees, 5_000);
  assert.equal((await invoicesIn(desk.database).get("lotus", 11)).paidRupees, 0);
});

test("AI Connect's own client reads the tools, and its repeated payment is recorded once", async () => {
  const tools = new McpToolSource(`${desk.origin}/api/accounts/lotus/mcp`, "test", {
    announce: false,
    // Every request goes out three times, as a browser repeats one whose connection dropped.
    fetch: withIdempotencyKey(async (url, init) => {
      const headers = new Headers(init?.headers);
      headers.set("origin", desk.origin);
      headers.set("cookie", lotus);
      const copies = await Promise.all([1, 2, 3].map(() => fetch(url, { ...init, headers })));
      return copies[2]!;
    }),
  });

  const readOnlyTools = (await tools.listTools())
    .filter(({ annotations }) => annotations?.readOnlyHint)
    .map(({ name }) => name);
  assert.deepEqual(readOnlyTools, ["list_invoices", "get_invoice"]);

  await tools.callTool("record_payment", { ...C_Payment });
  assert.equal(await countPayments(), 1);
});
