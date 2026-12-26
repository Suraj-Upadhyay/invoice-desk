import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import type { T_Desk, T_Invoice } from "../../shared/types.ts";
import { openTestDesk } from "./testDesk.ts";
import type { T_TestDesk } from "./testDesk.ts";

let desk: T_TestDesk;
before(async () => {
  desk = await openTestDesk();
});
after(() => desk.close());

const post = (path: string, headers: Record<string, string>, body: unknown = {}) =>
  fetch(`${desk.origin}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });

test("the tools and the desk need a session", async () => {
  assert.equal((await post("/api/accounts/lotus/mcp", { origin: desk.origin })).status, 401);
  assert.equal((await fetch(`${desk.origin}/api/desk`)).status, 401);
});

test("a request from another site, or from no site, is refused", async () => {
  const cookie = await desk.signIn("lotus");
  assert.equal(
    (await post("/api/accounts/lotus/mcp", { cookie, origin: "https://evil.example" })).status,
    403,
  );
  assert.equal((await post("/api/accounts/lotus/mcp", { cookie })).status, 403);
});

test("a tab opened for one account cannot act on the account signed in since", async () => {
  const cookie = await desk.signIn("harbour");
  assert.equal(
    (await post("/api/accounts/lotus/mcp", { cookie, origin: desk.origin })).status,
    403,
  );
});

test("signing out ends the session on the server", async () => {
  const cookie = await desk.signIn("lotus");
  await fetch(`${desk.origin}/api/session`, {
    method: "DELETE",
    headers: { cookie, origin: desk.origin },
  });
  assert.equal((await fetch(`${desk.origin}/api/desk`, { headers: { cookie } })).status, 401);
});

test("the desk gives the account its own invoices and its usage", async () => {
  const cookie = await desk.signIn("harbour");
  const response = await fetch(`${desk.origin}/api/desk`, { headers: { cookie } });
  const { invoices, usage } = (await response.json()) as T_Desk;
  assert.deepEqual(
    invoices.map(({ customer }) => customer),
    ["Blue Door Cafe", "Corner Bakery"],
  );
  assert.deepEqual(usage, { used: 0, limit: 200 });
});

test("the filters give what the tool says they give", async () => {
  const cookie = await desk.signIn("lotus");
  const numbers = async (filter: object) => {
    const { text } = await desk.call(cookie, "lotus", "list_invoices", filter);
    return JSON.parse(text).map(({ number }: T_Invoice) => number);
  };
  assert.deepEqual(await numbers({}), [11, 12, 13, 14, 15]);
  assert.deepEqual(await numbers({ status: "overdue" }), [11, 12]);
  assert.deepEqual(await numbers({ status: "unpaid", customer: "green" }), [12, 14]);
  assert.deepEqual(await numbers({ status: "paid" }), []);
  assert.deepEqual(await numbers({ customer: "%" }), []);
});
